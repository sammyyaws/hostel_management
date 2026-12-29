import re
from unittest.mock import patch

from django.core import mail
from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase
from rest_framework.throttling import ScopedRateThrottle

from accounts.models import User, UserRole
from core.utils import notify

OLD, NEW = "Str0ngPass!word", "An0therPass!word"


class AccountTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.client.defaults["HTTP_HOST"] = "localhost"
        self.user = User.objects.create_user("kofi@tyb.test", OLD, role=UserRole.STUDENT)

    def post(self, path, **data):
        return self.client.post(f"/api/auth/{path}/", data, format="json")

    def login(self, password):
        return self.post("login", login="kofi@tyb.test", password=password)

    def reset_link(self):
        self.assertEqual(self.post("password-reset", email="KOFI@tyb.test").status_code, 200)
        return re.search(r"uid=([^&]+)&token=(\S+)", mail.outbox[-1].body).groups()

    def test_reset_changes_password_and_signs_out_old_sessions(self):
        session = self.login(OLD).data
        uid, token = self.reset_link()

        self.assertEqual(self.post("password-reset/confirm", uid=uid, token=token, password=NEW).status_code, 200)
        self.assertEqual(self.login(OLD).status_code, 401)
        self.assertEqual(self.login(NEW).status_code, 200)

        # The old token no longer works, and neither does one made from the old refresh token.
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {session['access']}")
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)
        refreshed = self.post("token/refresh", refresh=session["refresh"])
        if refreshed.status_code == 200:
            self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {refreshed.data['access']}")
            self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)

    def test_reset_link_works_once_and_rejects_weak_or_fake(self):
        uid, token = self.reset_link()
        self.assertEqual(self.post("password-reset/confirm", uid=uid, token=token, password="123").status_code, 400)
        self.assertEqual(self.post("password-reset/confirm", uid="!!", token=token, password=NEW).status_code, 400)
        self.assertEqual(self.post("password-reset/confirm", uid=uid, token="x-y", password=NEW).status_code, 400)
        self.assertEqual(self.post("password-reset/confirm", uid=uid, token=token, password=NEW).status_code, 200)
        self.assertEqual(self.post("password-reset/confirm", uid=uid, token=token, password=OLD).status_code, 400)

    def test_reset_does_not_reveal_accounts(self):
        known = self.post("password-reset", email="kofi@tyb.test")
        unknown = self.post("password-reset", email="nobody@tyb.test")
        self.assertEqual((known.status_code, known.data), (unknown.status_code, unknown.data))
        self.assertEqual(len(mail.outbox), 1)

    def test_login_attempts_are_limited(self):
        with patch.object(ScopedRateThrottle, "THROTTLE_RATES", {"login": "3/min"}):
            codes = [self.login("wrong").status_code for _ in range(4)]
        self.assertEqual(codes, [401, 401, 401, 429])

    @override_settings(EMAIL_HOST="smtp.example.com", HOSTEL_NAME="Maple Court")
    def test_notifications_are_emailed_with_the_client_name(self):
        with self.captureOnCommitCallbacks(execute=True):
            notify(self.user, "Booking confirmed", "Your bed is ready.")
        self.assertEqual(mail.outbox[0].subject, "Maple Court: Booking confirmed")

    @override_settings(EMAIL_HOST="smtp.example.com", EMAIL_BACKEND="broken.Backend")
    def test_email_failure_does_not_break_the_request(self):
        with self.assertLogs("core.utils", "ERROR"), self.captureOnCommitCallbacks(execute=True):
            self.assertIsNotNone(notify(self.user, "Hello", "World"))
