from rest_framework import serializers

from .models import Announcement, AnnouncementAudience, Notification
from .services import announcement_status


class NotificationSerializer(serializers.ModelSerializer):
    type_display = serializers.CharField(source="get_type_display", read_only=True)

    class Meta:
        model = Notification
        fields = ["id", "title", "message", "type", "type_display", "is_read", "created_at"]
        read_only_fields = fields


class AnnouncementSerializer(serializers.ModelSerializer):
    status = serializers.SerializerMethodField()
    audience_display = serializers.SerializerMethodField()
    created_by_email = serializers.EmailField(source="created_by.email", read_only=True)
    read_count = serializers.IntegerField(source="reads.count", read_only=True)
    is_read = serializers.SerializerMethodField()
    publish_now = serializers.BooleanField(
        write_only=True, required=False, default=False,
        help_text="Publish immediately (sets published_at to now).",
    )

    class Meta:
        model = Announcement
        fields = [
            "id", "title", "message", "audience", "audience_display", "block",
            "status", "published_at", "expires_at", "publish_now",
            "created_by_email", "read_count", "is_read", "created_at",
        ]
        read_only_fields = ["id", "created_by_email", "created_at"]

    def get_status(self, obj):
        return announcement_status(obj)

    def get_audience_display(self, obj):
        if obj.audience == AnnouncementAudience.RESIDENTS:
            return obj.block or "All Residents"
        return {
            AnnouncementAudience.ALL: "Everyone",
            AnnouncementAudience.STAFF: "Staff",
            AnnouncementAudience.PORTERS: "Porters",
            AnnouncementAudience.ADMIN: "Managers",
        }.get(obj.audience, obj.audience)

    def get_is_read(self, obj):
        request = self.context.get("request")
        if not request:
            return None
        return any(r.user_id == request.user.id for r in obj.reads.all())

    def validate(self, attrs):
        from django.utils import timezone

        if attrs.pop("publish_now", False):
            attrs["published_at"] = timezone.now()
        audience = attrs.get("audience", getattr(self.instance, "audience", None))
        if attrs.get("block") and audience != AnnouncementAudience.RESIDENTS:
            raise serializers.ValidationError({"block": "A block can only be set when the audience is RESIDENTS."})
        published = attrs.get("published_at", getattr(self.instance, "published_at", None))
        expires = attrs.get("expires_at", getattr(self.instance, "expires_at", None))
        if published and expires and expires <= published:
            raise serializers.ValidationError({"expires_at": "Expiry must be after the publish date."})
        return attrs
