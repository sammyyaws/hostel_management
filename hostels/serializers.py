from django.db import transaction
from rest_framework import serializers

from core.permissions import is_management

from .models import (
    Hostel,
    HostelSetting,
    Room,
    RoomBed,
    RoomGender,
    RoomMedia,
    RoomMediaCategory,
    RoomMediaType,
    RoomStatus,
    RoomType,
)
from .services import bed_availability, default_hostel, refresh_room_status, sync_beds_to_capacity


class HostelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hostel
        fields = ["id", "name", "address", "description", "status", "created_at"]
        read_only_fields = ["id", "created_at"]


class HostelSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = HostelSetting
        fields = ["id", "setting_key", "setting_value", "description", "updated_at"]
        read_only_fields = ["id", "updated_at"]


class RoomTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomType
        fields = ["id", "name", "description", "capacity", "base_price", "status"]
        read_only_fields = ["id"]


class RoomBedSerializer(serializers.ModelSerializer):
    room_code = serializers.CharField(source="room.room_code", read_only=True)
    availability = serializers.SerializerMethodField()
    resident = serializers.SerializerMethodField()

    class Meta:
        model = RoomBed
        fields = ["id", "room", "room_code", "bed_label", "status", "availability", "resident", "created_at"]
        read_only_fields = ["id", "room", "room_code", "bed_label", "created_at"]

    def get_availability(self, obj):
        return bed_availability(obj)

    def get_resident(self, obj):
        # Only admins and porters may see who sleeps where.
        request = self.context.get("request")
        if not request or not is_management(request.user):
            return None
        allocation = next((a for a in obj.allocations.all() if a.status == "ACTIVE"), None)
        if allocation is None:
            return None
        student = allocation.resident.student
        return {
            "allocation_id": allocation.id,
            "resident_id": allocation.resident_id,
            "full_name": student.full_name,
            "student_id": student.student_id,
        }


class RoomMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomMedia
        fields = ["id", "media_type", "category", "url", "is_cover", "sort_order"]


MEDIA_FIELDS = {
    "bedroom_photos": RoomMediaCategory.BEDROOM,
    "kitchen_photos": RoomMediaCategory.KITCHEN,
    "washroom_photos": RoomMediaCategory.WASHROOM,
}


class RoomSerializer(serializers.ModelSerializer):
    hostel = serializers.PrimaryKeyRelatedField(queryset=Hostel.objects.all(), required=False)
    room_type = serializers.PrimaryKeyRelatedField(queryset=RoomType.objects.all(), required=False)
    room_type_name = serializers.CharField(
        required=False,
        help_text="Name of the room type (e.g. '4-Bed Room'). Created if it does not exist.",
    )
    status_display = serializers.SerializerMethodField()
    gender_display = serializers.CharField(source="get_gender_display", read_only=True)
    occupied = serializers.SerializerMethodField()
    reserved = serializers.SerializerMethodField()
    available = serializers.SerializerMethodField()
    beds = RoomBedSerializer(many=True, read_only=True)

    bedroom_photos = serializers.ListField(child=serializers.URLField(), required=False)
    kitchen_photos = serializers.ListField(child=serializers.URLField(), required=False)
    washroom_photos = serializers.ListField(child=serializers.URLField(), required=False)
    room_video = serializers.URLField(required=False, allow_null=True, allow_blank=True)
    cover_photo = serializers.SerializerMethodField()

    class Meta:
        model = Room
        fields = [
            "id",
            "hostel",
            "room_code",
            "block",
            "floor",
            "gender",
            "gender_display",
            "room_type",
            "room_type_name",
            "price",
            "capacity",
            "status",
            "status_display",
            "occupied",
            "reserved",
            "available",
            "published",
            "beds",
            "bedroom_photos",
            "kitchen_photos",
            "washroom_photos",
            "room_video",
            "cover_photo",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
        # Room code uniqueness is checked in validate() (hostel defaults to the main one).
        validators = []

    # --- read helpers -------------------------------------------------

    def _counts(self, obj):
        if not hasattr(obj, "_bed_counts"):
            counts = {"Available": 0, "Reserved": 0, "Occupied": 0, "Maintenance": 0}
            for bed in obj.beds.all():
                counts[bed_availability(bed)] += 1
            obj._bed_counts = counts
        return obj._bed_counts

    def get_occupied(self, obj):
        return self._counts(obj)["Occupied"]

    def get_reserved(self, obj):
        return self._counts(obj)["Reserved"]

    def get_available(self, obj):
        if obj.status == RoomStatus.MAINTENANCE:
            return 0
        return self._counts(obj)["Available"]

    def get_status_display(self, obj):
        """Matches the frontend: Available | Full | Maintenance."""
        if obj.status == RoomStatus.MAINTENANCE:
            return "Maintenance"
        return "Available" if self.get_available(obj) > 0 else "Full"

    def get_cover_photo(self, obj):
        media = [m for m in obj.media.all() if m.media_type == RoomMediaType.IMAGE]
        cover = next((m for m in media if m.is_cover), None) or (media[0] if media else None)
        return cover.url if cover else None

    def to_representation(self, instance):
        data = super().to_representation(instance)
        media = list(instance.media.all())
        for field, category in MEDIA_FIELDS.items():
            data[field] = [m.url for m in media if m.media_type == RoomMediaType.IMAGE and m.category == category]
        video = next((m for m in media if m.media_type == RoomMediaType.VIDEO), None)
        data["room_video"] = video.url if video else None
        data["room_type_name"] = instance.room_type.name
        return data

    # --- write helpers ------------------------------------------------

    def validate(self, attrs):
        if self.instance is None and not attrs.get("room_type") and not attrs.get("room_type_name"):
            raise serializers.ValidationError({"room_type_name": "Give a room type."})

        hostel = attrs.get("hostel") or (self.instance.hostel if self.instance else None)
        code = attrs.get("room_code")
        if code:
            code = code.strip()
            attrs["room_code"] = code
            qs = Room.objects.filter(hostel=hostel or default_hostel(), room_code__iexact=code)
            if self.instance is not None:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError({"room_code": "A room with this code already exists."})

        capacity = attrs.get("capacity")
        if capacity is not None and not 1 <= capacity <= 20:
            raise serializers.ValidationError({"capacity": "Capacity must be between 1 and 20 beds."})
        price = attrs.get("price")
        if price is not None and price < 0:
            raise serializers.ValidationError({"price": "Price cannot be negative."})
        if attrs.get("bedroom_photos") == [] and self.instance is None and attrs.get("published"):
            raise serializers.ValidationError({"bedroom_photos": "Add at least one bedroom photo before publishing."})
        return attrs

    def _resolve_room_type(self, validated_data):
        name = (validated_data.pop("room_type_name", "") or "").strip()
        if validated_data.get("room_type") or not name:
            return
        room_type = RoomType.objects.filter(name__iexact=name).first()
        if room_type is None:
            room_type = RoomType.objects.create(
                name=name,
                capacity=validated_data.get("capacity") or 1,
                base_price=validated_data.get("price") or 0,
            )
        validated_data["room_type"] = room_type

    def _save_media(self, room, media_data):
        for field, category in MEDIA_FIELDS.items():
            if field not in media_data:
                continue
            room.media.filter(media_type=RoomMediaType.IMAGE, category=category).delete()
            for order, url in enumerate(media_data[field]):
                RoomMedia.objects.create(
                    room=room,
                    media_type=RoomMediaType.IMAGE,
                    category=category,
                    url=url,
                    is_cover=(category == RoomMediaCategory.BEDROOM and order == 0),
                    sort_order=order,
                )
        if "room_video" in media_data:
            room.media.filter(media_type=RoomMediaType.VIDEO).delete()
            if media_data["room_video"]:
                RoomMedia.objects.create(
                    room=room,
                    media_type=RoomMediaType.VIDEO,
                    category=RoomMediaCategory.BEDROOM,
                    url=media_data["room_video"],
                )

    def _pop_media(self, validated_data):
        keys = list(MEDIA_FIELDS) + ["room_video"]
        return {k: validated_data.pop(k) for k in keys if k in validated_data}

    @transaction.atomic
    def create(self, validated_data):
        media = self._pop_media(validated_data)
        self._resolve_room_type(validated_data)
        validated_data.setdefault("hostel", default_hostel())
        room = Room.objects.create(**validated_data)
        sync_beds_to_capacity(room)
        self._save_media(room, media)
        return room

    @transaction.atomic
    def update(self, instance, validated_data):
        media = self._pop_media(validated_data)
        self._resolve_room_type(validated_data)
        capacity_changed = "capacity" in validated_data and validated_data["capacity"] != instance.capacity
        room = super().update(instance, validated_data)
        if capacity_changed:
            try:
                sync_beds_to_capacity(room)
            except ValueError as exc:
                raise serializers.ValidationError({"capacity": str(exc)})
        self._save_media(room, media)
        refresh_room_status(room)
        return room
