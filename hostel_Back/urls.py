"""
URL configuration for hostel_Back project.

All endpoints live under /api/. Auth endpoints are under /api/auth/;
everything else is registered on the router below.
"""
from django.conf import settings
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve
from rest_framework.routers import DefaultRouter

from accounts.views import StaffViewSet, StudentLookupViewSet
from bookings.views import AllocationViewSet, BookingViewSet
from complaints.views import ComplaintViewSet
from core.uploads import UploadView
from hostels.views import HostelSettingViewSet, HostelViewSet, RoomBedViewSet, RoomTypeViewSet, RoomViewSet
from maintenance.views import MaintenanceRequestViewSet
from notifications.views import AnnouncementViewSet, NotificationViewSet
from payments.views import PaymentViewSet
from reports.views import AuditLogViewSet, DashboardView, ReportViewSet
from residents.views import ResidentViewSet, StudentDashboardView

router = DefaultRouter()
router.register("rooms", RoomViewSet, basename="room")
router.register("beds", RoomBedViewSet, basename="bed")
router.register("room-types", RoomTypeViewSet, basename="room-type")
router.register("hostels", HostelViewSet, basename="hostel")
router.register("settings", HostelSettingViewSet, basename="setting")
router.register("bookings", BookingViewSet, basename="booking")
router.register("allocations", AllocationViewSet, basename="allocation")
router.register("payments", PaymentViewSet, basename="payment")
router.register("residents", ResidentViewSet, basename="resident")
router.register("students", StudentLookupViewSet, basename="student")
router.register("staff", StaffViewSet, basename="staff")
router.register("complaints", ComplaintViewSet, basename="complaint")
router.register("maintenance", MaintenanceRequestViewSet, basename="maintenance")
router.register("notifications", NotificationViewSet, basename="notification")
router.register("announcements", AnnouncementViewSet, basename="announcement")
router.register("reports", ReportViewSet, basename="report")
router.register("audit-logs", AuditLogViewSet, basename="audit-log")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    # Must come before the router so it is not read as a booking id.
    path("api/bookings/", include("bookings.urls")),
    path("api/uploads/", UploadView.as_view(), name="upload"),
    path("api/dashboard/", DashboardView.as_view(), name="dashboard"),
    path("api/student/dashboard/", StudentDashboardView.as_view(), name="student-dashboard"),
    path("api/", include(router.urls)),
]

if settings.SERVE_MEDIA:
    urlpatterns += [
        re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT}),
    ]
