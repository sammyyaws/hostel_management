from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.permissions import IsManagement, is_admin, is_management
from core.utils import log_action

from .models import Announcement, AnnouncementRead
from .serializers import AnnouncementSerializer, NotificationSerializer
from .services import announcement_status, announcements_for


class NotificationViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """
    The signed-in user's notifications.
    ?unread=true for unread only.
    """

    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = self.request.user.notifications.all()
        if self.request.query_params.get("unread") == "true":
            qs = qs.filter(is_read=False)
        return qs

    @action(detail=True, methods=["post"])
    def read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save(update_fields=["is_read"])
        return Response(self.get_serializer(notification).data)

    @action(detail=False, methods=["post"], url_path="read-all")
    def read_all(self, request):
        updated = self.request.user.notifications.filter(is_read=False).update(is_read=True)
        return Response({"updated": updated})

    @action(detail=False, methods=["get"], url_path="unread-count")
    def unread_count(self, request):
        return Response({"count": self.request.user.notifications.filter(is_read=False).count()})


class AnnouncementViewSet(viewsets.ModelViewSet):
    """
    Announcements.

    Everyone: GET /announcements/feed/ (published ones meant for them),
              POST /announcements/{id}/read/
    Admins/porters: full CRUD and GET /announcements/ (all, incl. drafts),
              POST /announcements/{id}/publish/

    Audience: ALL | RESIDENTS (optionally with block="Block A") | STAFF | PORTERS | ADMIN
    Filters (management list): ?status=Draft|Scheduled|Published|Expired&audience=RESIDENTS&search=water
    """

    serializer_class = AnnouncementSerializer

    def get_permissions(self):
        if self.action in ("feed", "read", "retrieve"):
            return [IsAuthenticated()]
        return [IsManagement()]

    def get_queryset(self):
        user = self.request.user
        base = Announcement.objects.select_related("created_by").prefetch_related("reads")
        if self.action in ("feed", "read") or (self.action == "retrieve" and not is_management(user)):
            return announcements_for(user).select_related("created_by").prefetch_related("reads")

        params = self.request.query_params
        if params.get("audience"):
            base = base.filter(audience=params["audience"].upper())
        if params.get("search"):
            base = base.filter(title__icontains=params["search"])
        return base

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        wanted = request.query_params.get("status")
        if wanted:
            now = timezone.now()
            qs = [a for a in qs if announcement_status(a, now).lower() == wanted.lower()]
        return Response(self.get_serializer(qs, many=True).data)

    def perform_create(self, serializer):
        announcement = serializer.save(created_by=self.request.user)
        log_action(self.request.user, "Created announcement", announcement, announcement.title)

    def perform_update(self, serializer):
        announcement = serializer.save()
        log_action(self.request.user, "Updated announcement", announcement, announcement.title)

    def destroy(self, request, *args, **kwargs):
        announcement = self.get_object()
        if not is_admin(request.user) and announcement.created_by_id != request.user.id:
            return Response({"detail": "You can only delete your own announcements."}, status=status.HTTP_403_FORBIDDEN)
        log_action(request.user, "Deleted announcement", announcement, announcement.title)
        announcement.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=["get"])
    def feed(self, request):
        return Response(self.get_serializer(self.get_queryset(), many=True).data)

    @action(detail=True, methods=["post"])
    def read(self, request, pk=None):
        announcement = self.get_object()
        AnnouncementRead.objects.get_or_create(announcement=announcement, user=request.user)
        return Response({"detail": "Marked as read."})

    @action(detail=True, methods=["post"])
    def publish(self, request, pk=None):
        announcement = self.get_object()
        announcement.published_at = timezone.now()
        announcement.save(update_fields=["published_at"])
        log_action(request.user, "Published announcement", announcement, announcement.title)
        return Response(self.get_serializer(announcement).data)
