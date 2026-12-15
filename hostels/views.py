from django.db.models import Prefetch, Q
from rest_framework import mixins, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from core.permissions import IsAdmin, IsManagement, IsManagementOrReadOnly, is_admin, is_management
from core.utils import log_action

from .models import Hostel, HostelSetting, Room, RoomBed, RoomBedStatus, RoomMedia, RoomStatus, RoomType, RoomTypeStatus
from .serializers import (
    HostelSerializer,
    HostelSettingSerializer,
    RoomBedSerializer,
    RoomSerializer,
    RoomTypeSerializer,
)
from .services import bed_availability, beds_with_occupancy, refresh_room_status


def bed_queryset():
    from bookings.models import Allocation

    return beds_with_occupancy(RoomBed.objects.select_related("room")).prefetch_related(
        Prefetch(
            "allocations",
            queryset=Allocation.objects.filter(status="ACTIVE").select_related("resident__student"),
        )
    )


class RoomViewSet(viewsets.ModelViewSet):
    """
    Rooms with their beds and media.

    Anyone can list/view published rooms (the public rooms page).
    Admins and porters see every room and can create, edit and delete.

    Filters: ?block=Block A&floor=1st Floor&gender=MALE&room_type=4-Bed Room
             ?status=Available|Full|Maintenance&published=true&search=A10
    """

    serializer_class = RoomSerializer
    permission_classes = [IsManagementOrReadOnly]

    def get_queryset(self):
        qs = Room.objects.select_related("hostel", "room_type").prefetch_related(
            Prefetch("beds", queryset=bed_queryset()),
            Prefetch("media", queryset=RoomMedia.objects.all()),
        )
        user = self.request.user
        params = self.request.query_params

        if not is_management(user):
            qs = qs.filter(published=True)
        elif params.get("published") in ("true", "false"):
            qs = qs.filter(published=params["published"] == "true")

        if params.get("block"):
            qs = qs.filter(block__iexact=params["block"])
        if params.get("floor"):
            qs = qs.filter(floor__iexact=params["floor"])
        if params.get("gender"):
            qs = qs.filter(gender__in=[params["gender"].upper(), "UNASSIGNED"])
        if params.get("room_type"):
            value = params["room_type"]
            qs = qs.filter(room_type_id=value) if value.isdigit() else qs.filter(room_type__name__iexact=value)
        if params.get("search"):
            term = params["search"]
            qs = qs.filter(Q(room_code__icontains=term) | Q(block__icontains=term))

        wanted = (params.get("status") or "").lower()
        if wanted == "maintenance":
            qs = qs.filter(status=RoomStatus.MAINTENANCE)
        elif wanted in ("available", "full"):
            rooms = [r for r in qs.exclude(status=RoomStatus.MAINTENANCE)
                     if any(bed_availability(b) == "Available" for b in r.beds.all()) == (wanted == "available")]
            return qs.filter(pk__in=[r.pk for r in rooms])
        return qs

    def perform_create(self, serializer):
        room = serializer.save()
        log_action(self.request.user, "Created room", room, room.room_code)

    def perform_update(self, serializer):
        room = serializer.save()
        log_action(self.request.user, "Updated room", room, room.room_code)

    def destroy(self, request, *args, **kwargs):
        room = self.get_object()
        if not is_admin(request.user):
            return Response({"detail": "Only administrators can delete rooms."}, status=status.HTTP_403_FORBIDDEN)
        if room.bookings.exists() or room.allocations.exists():
            return Response(
                {"detail": "This room has booking history and cannot be deleted. Unpublish it instead."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        log_action(request.user, "Deleted room", room, room.room_code)
        room.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class RoomBedViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """
    Beds. Admins and porters can list them (e.g. for the allocate-bed form)
    and set a bed to MAINTENANCE or back to AVAILABLE.

    Filters: ?room=3&block=Block A&availability=Available
    """

    serializer_class = RoomBedSerializer
    permission_classes = [IsManagement]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        qs = bed_queryset()
        params = self.request.query_params
        if params.get("room"):
            qs = qs.filter(room_id=params["room"])
        if params.get("block"):
            qs = qs.filter(room__block__iexact=params["block"])
        wanted = params.get("availability")
        if wanted:
            return qs.filter(pk__in=[b.pk for b in qs if bed_availability(b).lower() == wanted.lower()])
        return qs

    def partial_update(self, request, *args, **kwargs):
        bed = self.get_object()
        new_status = (request.data.get("status") or "").upper()
        if new_status not in (RoomBedStatus.AVAILABLE, RoomBedStatus.MAINTENANCE):
            return Response(
                {"status": "Set status to AVAILABLE or MAINTENANCE. Occupancy is managed through allocations."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if new_status == RoomBedStatus.MAINTENANCE and bed_availability(bed) in ("Occupied", "Reserved"):
            return Response(
                {"status": "This bed is booked or occupied. Reallocate the resident first."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        bed.status = new_status
        bed.save(update_fields=["status"])
        refresh_room_status(bed.room)
        log_action(request.user, f"Set bed to {new_status}", bed, str(bed))
        return Response(self.get_serializer(self.get_queryset().get(pk=bed.pk)).data)


class RoomTypeViewSet(viewsets.ModelViewSet):
    """Room types. Anyone can list active ones; admins manage them."""

    serializer_class = RoomTypeSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdmin()]

    def get_queryset(self):
        qs = RoomType.objects.all()
        if not is_management(self.request.user):
            qs = qs.filter(status=RoomTypeStatus.ACTIVE)
        return qs

    def destroy(self, request, *args, **kwargs):
        room_type = self.get_object()
        if room_type.rooms.exists():
            return Response(
                {"detail": "Rooms use this type. Set it to INACTIVE instead."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)


class HostelViewSet(viewsets.ModelViewSet):
    serializer_class = HostelSerializer
    queryset = Hostel.objects.all()

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [IsManagement()]
        return [IsAdmin()]


class HostelSettingViewSet(viewsets.ModelViewSet):
    serializer_class = HostelSettingSerializer
    queryset = HostelSetting.objects.all()
    permission_classes = [IsAdmin]
