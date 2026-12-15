import shutil
import tempfile
from datetime import timedelta

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import Student, User, UserRole
from bookings.models import Allocation, Booking
from bookings.services import expire_overdue_bookings
from hostels.models import RoomBed

MEDIA = tempfile.mkdtemp()


@override_settings(MEDIA_ROOT=MEDIA, PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class HostelFlowTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def setUp(self):
        self.client.defaults["HTTP_HOST"] = "localhost"
        self.admin = User.objects.create_user("admin@tyb.test", "Adm1nPass!x", role=UserRole.ADMIN)
        self.porter = User.objects.create_user("porter@tyb.test", "P0rterPass!x", role=UserRole.PORTER)

    # helpers -------------------------------------------------------------
    def as_user(self, user):
        self.client.force_authenticate(user)

    def register(self, email="kofi@tyb.test", student_id="TYB-2026-001", gender="MALE"):
        self.client.force_authenticate(None)
        res = self.client.post("/api/auth/register/", {
            "email": email, "password": "Str0ngPass!word", "full_name": "Kofi Mensah",
            "student_id": student_id, "gender": gender, "phone": "0241234567",
        }, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        return User.objects.get(email=email)

    def create_room(self, code="A102", capacity=2, gender="MALE", **extra):
        self.as_user(self.admin)
        payload = {
            "room_code": code, "block": "Block A", "floor": "1st Floor",
            "room_type_name": f"{capacity}-Bed Room", "price": "2500.00",
            "capacity": capacity, "gender": gender, "published": True,
            "bedroom_photos": ["http://example.com/a.jpg"], **extra,
        }
        res = self.client.post("/api/rooms/", payload, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        return res.data

    # tests ---------------------------------------------------------------
    def test_login_with_email_or_student_id(self):
        self.register()
        for login in ("kofi@tyb.test", "tyb-2026-001"):
            res = self.client.post("/api/auth/login/", {"login": login, "password": "Str0ngPass!word"}, format="json")
            self.assertEqual(res.status_code, 200, res.data)
            self.assertEqual(res.data["user"]["full_name"], "Kofi Mensah")
        res = self.client.post("/api/auth/login/", {"login": "kofi@tyb.test", "password": "wrong"}, format="json")
        self.assertEqual(res.status_code, 401)

    def test_profile_endpoint(self):
        user = self.register()
        self.as_user(user)
        res = self.client.get("/api/auth/student/profile/")
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.data["is_profile_complete"])
        res = self.client.patch("/api/auth/student/profile/", {"program": "CS", "year_of_study": 2, "gender": "FEMALE"}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data["is_profile_complete"])
        self.assertEqual(res.data["gender"], "MALE")  # gender is fixed at registration

    def test_room_creation_makes_beds_and_media(self):
        room = self.create_room(capacity=3, kitchen_photos=["http://example.com/k.jpg"], room_video="http://example.com/v.mp4")
        self.assertEqual([b["bed_label"] for b in room["beds"]], ["Bed 01", "Bed 02", "Bed 03"])
        self.assertEqual(room["available"], 3)
        self.assertEqual(room["status_display"], "Available")
        self.assertEqual(room["kitchen_photos"], ["http://example.com/k.jpg"])
        self.assertEqual(room["room_video"], "http://example.com/v.mp4")
        self.assertEqual(room["cover_photo"], "http://example.com/a.jpg")

        res = self.client.patch(f"/api/rooms/{room['id']}/", {"capacity": 4}, format="json")
        self.assertEqual(len(res.data["beds"]), 4)
        res = self.client.patch(f"/api/rooms/{room['id']}/", {"capacity": 2}, format="json")
        self.assertEqual(len(res.data["beds"]), 2)

    def test_public_sees_only_published_rooms(self):
        self.create_room("A102")
        self.create_room("A103", published=False)
        self.client.force_authenticate(None)
        res = self.client.get("/api/rooms/")
        self.assertEqual([r["room_code"] for r in res.data], ["A102"])
        self.assertIsNone(res.data[0]["beds"][0]["resident"])
        self.assertEqual(self.client.post("/api/rooms/", {}, format="json").status_code, 401)

    def test_full_booking_flow(self):
        room = self.create_room(capacity=2, gender="MALE")
        bed_id = room["beds"][0]["id"]
        student = self.register()

        # eligibility: existing account, matching gender
        self.client.force_authenticate(None)
        res = self.client.post("/api/bookings/check-eligibility/", {
            "email": "kofi@tyb.test", "gender": "MALE", "room_id": room["id"], "bed_id": bed_id,
        }, format="json")
        self.assertTrue(res.data["exists"])
        self.assertTrue(res.data["eligible"], res.data)

        # book
        self.as_user(student)
        res = self.client.post("/api/bookings/", {"bed_id": bed_id}, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        booking_id = res.data["id"]
        self.assertEqual(res.data["status"], "PENDING_PAYMENT")
        self.assertIsNotNone(res.data["expires_at"])

        # a second booking by the same student is refused
        other_bed = room["beds"][1]["id"]
        res = self.client.post("/api/bookings/", {"bed_id": other_bed}, format="json")
        self.assertEqual(res.status_code, 400)

        # bed now shows as reserved, and another student cannot take it
        res = self.client.get(f"/api/rooms/{room['id']}/")
        self.assertEqual(res.data["beds"][0]["availability"], "Reserved")
        other = self.register("yaw@tyb.test", "TYB-2026-002")
        self.as_user(other)
        self.assertEqual(self.client.post("/api/bookings/", {"bed_id": bed_id}, format="json").status_code, 400)

        # upload proof
        self.as_user(student)
        upload = SimpleUploadedFile("proof.png", b"\x89PNG fake", content_type="image/png")
        res = self.client.post("/api/uploads/", {"file": upload}, format="multipart")
        self.assertEqual(res.status_code, 201, res.data)
        url = res.data["url"]
        res = self.client.post(f"/api/bookings/{booking_id}/payment-proof/", {
            "file_url": url, "amount": "2500.00", "payment_method": "MOBILE_MONEY", "reference_code": "MM123",
        }, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["status"], "PAYMENT_PROOF_SUBMITTED")
        self.assertEqual(res.data["payment_summary"]["status"], "Pending Verification")

        # porter rejects the proof -> back to pending payment
        self.as_user(self.porter)
        payment_id = self.client.get("/api/payments/?status=PENDING").data[0]["id"]
        res = self.client.post(f"/api/payments/{payment_id}/reject/", {"notes": "Blurry image"}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(Booking.objects.get(pk=booking_id).status, "PENDING_PAYMENT")

        # student resubmits, porter verifies -> confirmed and allocated
        self.as_user(student)
        self.client.post(f"/api/bookings/{booking_id}/payment-proof/", {
            "file_url": url, "amount": "2500.00", "payment_method": "MOBILE_MONEY",
        }, format="json")
        self.as_user(self.porter)
        payment_id = self.client.get("/api/payments/?status=PENDING").data[0]["id"]
        res = self.client.post(f"/api/payments/{payment_id}/verify/", {}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["status_display"], "Confirmed")

        booking = Booking.objects.get(pk=booking_id)
        self.assertEqual(booking.status, "CONFIRMED")
        allocation = Allocation.objects.get(booking=booking, status="ACTIVE")
        self.assertEqual(RoomBed.objects.get(pk=bed_id).status, "OCCUPIED")

        # residents list shows them as paid
        res = self.client.get("/api/residents/")
        self.assertEqual(res.data[0]["payment"]["label"], "Paid")
        self.assertEqual(res.data[0]["allocation"]["bed_label"], "Bed 01")

        # student dashboard
        self.as_user(student)
        res = self.client.get("/api/student/dashboard/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["accommodation"]["room_code"], "A102")
        self.assertEqual(res.data["payment"]["status"], "Paid")
        self.assertGreater(res.data["unread_notifications"], 0)

        # complaint + maintenance as resident
        res = self.client.post("/api/complaints/", {
            "category": "Plumbing", "title": "Leaking tap", "description": "Bathroom tap leaks",
        }, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        complaint_id = res.data["id"]
        self.assertEqual(res.data["status_display"], "Pending")
        res = self.client.post("/api/maintenance/", {"issue_type": "Electrical", "description": "Light out"}, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["room_code"], "A102")

        self.as_user(self.porter)
        res = self.client.patch(f"/api/complaints/{complaint_id}/", {"status": "RESOLVED"}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertIsNotNone(res.data["resolved_at"])

        # reallocate to bed 2, then check out
        res = self.client.post(f"/api/allocations/{allocation.id}/reallocate/", {"bed": other_bed}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["bed_label"], "Bed 02")
        self.assertEqual(RoomBed.objects.get(pk=bed_id).status, "AVAILABLE")
        new_id = res.data["id"]
        res = self.client.post(f"/api/allocations/{new_id}/release/", {}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(Booking.objects.get(pk=booking_id).status, "COMPLETED")
        res = self.client.get(f"/api/rooms/{room['id']}/")
        self.assertEqual(res.data["available"], 2)

        # admin dashboard and a report
        self.as_user(self.admin)
        res = self.client.get("/api/dashboard/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["finance"]["verified_amount"], "2500.00")
        res = self.client.post("/api/reports/", {"title": "Money", "report_type": "FINANCIAL"}, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["data"]["verified_amount"], "2500.00")

    def test_gender_mismatch_is_refused(self):
        room = self.create_room(gender="FEMALE")
        student = self.register(gender="MALE")
        self.as_user(student)
        res = self.client.post("/api/bookings/", {"bed_id": room["beds"][0]["id"]}, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("opposite gender", res.data["detail"])

    def test_unpaid_booking_expires(self):
        room = self.create_room()
        student = self.register()
        self.as_user(student)
        booking_id = self.client.post("/api/bookings/", {"bed_id": room["beds"][0]["id"]}, format="json").data["id"]
        Booking.objects.filter(pk=booking_id).update(expires_at=timezone.now() - timedelta(minutes=1))
        self.assertEqual(expire_overdue_bookings(), 1)
        self.assertEqual(Booking.objects.get(pk=booking_id).status, "EXPIRED")
        res = self.client.get(f"/api/rooms/{room['id']}/")
        self.assertEqual(res.data["beds"][0]["availability"], "Available")

    def test_direct_allocation_by_porter(self):
        room = self.create_room()
        student = self.register()
        self.as_user(self.porter)
        sid = self.client.get("/api/students/?search=kofi").data[0]["id"]
        res = self.client.post("/api/allocations/", {"student": sid, "bed": room["beds"][0]["id"]}, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["status"], "ACTIVE")
        self.assertEqual(Student.objects.get(pk=sid).bookings.get().status, "CONFIRMED")

    def test_role_permissions(self):
        student = self.register()
        self.as_user(student)
        for url in ("/api/residents/", "/api/allocations/", "/api/staff/", "/api/dashboard/", "/api/reports/"):
            self.assertEqual(self.client.get(url).status_code, 403, url)
        self.as_user(self.porter)
        self.assertEqual(self.client.get("/api/residents/").status_code, 200)
        self.assertEqual(self.client.get("/api/staff/").status_code, 403)
        self.assertEqual(self.client.get("/api/reports/").status_code, 403)

    def test_staff_management(self):
        self.as_user(self.admin)
        res = self.client.post("/api/staff/", {
            "full_name": "Daniel Owusu", "email": "daniel@tyb.test", "phone": "0559876543", "position": "PORTER",
        }, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["role"], "PORTER")
        self.assertTrue(res.data["temporary_password"])
        login = self.client.post("/api/auth/login/", {"login": "daniel@tyb.test", "password": res.data["temporary_password"]}, format="json")
        self.assertEqual(login.status_code, 200)
        res = self.client.delete(f"/api/staff/{res.data['id']}/")
        self.assertEqual(res.data["status"], "INACTIVE")

    def test_announcement_audience(self):
        room = self.create_room()
        student = self.register()
        self.as_user(self.porter)
        for title, audience, block in (("All", "ALL", ""), ("Block A", "RESIDENTS", "Block A"),
                                       ("Block B", "RESIDENTS", "Block B"), ("Porters", "PORTERS", "")):
            res = self.client.post("/api/announcements/", {
                "title": title, "message": "x", "audience": audience, "block": block or None, "publish_now": True,
            }, format="json")
            self.assertEqual(res.status_code, 201, res.data)
        self.client.post("/api/announcements/", {"title": "Draft", "message": "x", "audience": "ALL"}, format="json")
        sid = Student.objects.get(user=student).pk
        self.client.post("/api/allocations/", {"student": sid, "bed": room["beds"][0]["id"]}, format="json")

        self.as_user(student)
        titles = {a["title"] for a in self.client.get("/api/announcements/feed/").data}
        self.assertEqual(titles, {"All", "Block A"})
        self.as_user(self.porter)
        drafts = self.client.get("/api/announcements/?status=Draft").data
        self.assertEqual([a["title"] for a in drafts], ["Draft"])

    def test_upload_rejects_bad_types(self):
        self.as_user(self.admin)
        bad = SimpleUploadedFile("x.exe", b"MZ", content_type="application/octet-stream")
        self.assertEqual(self.client.post("/api/uploads/", {"file": bad}, format="multipart").status_code, 400)
        self.client.force_authenticate(None)
        ok = SimpleUploadedFile("a.png", b"x", content_type="image/png")
        self.assertEqual(self.client.post("/api/uploads/", {"file": ok}, format="multipart").status_code, 401)
