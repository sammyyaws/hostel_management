from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.models import UserRole
from bookings.models import AllocationStatus
from core.permissions import IsManagement, is_management, is_student
from core.tickets import current_resident
from core.utils import log_action, notify
from notifications.models import NotificationType

from .models import MaintenanceRequest, MaintenanceStatus
from .serializers import MaintenanceRequestSerializer

CLOSED = (MaintenanceStatus.RESOLVED, MaintenanceStatus.CLOSED)
STUDENT_FIELDS = {"issue_type", "description", "priority"}


class MaintenanceRequestViewSet(viewsets.ModelViewSet):
    """
    Maintenance requests.
    Students: report an issue in their room (room is filled in from their allocation).
    Admins/porters: see all, create for a resident {resident, issue_type, ...},
    update status/priority, assign to a staff member (assigned_to = staff id).
    Staff (cleaners etc.): see and update the status of requests assigned to them.

    Filters: ?status=OPEN&priority=URGENT&room=3&assigned_to=2
    """

    serializer_class = MaintenanceRequestSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        qs = MaintenanceRequest.objects.select_related("room", "resident__student", "assigned_to")
        user = self.request.user
        if is_student(user):
            qs = qs.filter(resident__student__user=user)
        elif user.role == UserRole.STAFF:
            qs = qs.filter(assigned_to__user=user)
        elif not is_management(user):
            return qs.none()
        params = self.request.query_params
        if params.get("status"):
            qs = qs.filter(status=params["status"].upper().replace(" ", "_"))
        if params.get("priority"):
            qs = qs.filter(priority=params["priority"].upper())
        if params.get("room"):
            qs = qs.filter(room_id=params["room"])
        if params.get("assigned_to"):
            qs = qs.filter(assigned_to_id=params["assigned_to"])
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if is_student(request.user):
            resident, allocation = current_resident(request.user)
            if allocation is None:
                return Response({"detail": "Only residents with a room can report maintenance issues."}, status=status.HTTP_400_BAD_REQUEST)
            fields = {k: v for k, v in data.items() if k in STUDENT_FIELDS}
            fields.update(resident=resident, room=allocation.room)
        elif is_management(request.user):
            resident = data.get("resident")
            if resident is None:
                return Response({"resident": "Choose the resident this request is for."}, status=status.HTTP_400_BAD_REQUEST)
            room = data.get("room")
            if room is None:
                allocation = resident.allocations.filter(status=AllocationStatus.ACTIVE).select_related("room").first()
                if allocation is None:
                    return Response({"room": "This resident has no room; choose the room."}, status=status.HTTP_400_BAD_REQUEST)
                room = allocation.room
            fields = dict(data, room=room)
        else:
            return Response({"detail": "You cannot create maintenance requests."}, status=status.HTTP_403_FORBIDDEN)

        item = MaintenanceRequest.objects.create(**fields)
        log_action(request.user, "Created maintenance request", item, item.issue_type)
        return Response(self.get_serializer(item).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        item = self.get_object()
        user = request.user
        if is_student(user):
            if item.status != MaintenanceStatus.OPEN:
                return Response({"detail": "Only open requests can be edited."}, status=status.HTTP_400_BAD_REQUEST)
            allowed = STUDENT_FIELDS
        elif is_management(user):
            allowed = {"status", "priority", "assigned_to", "issue_type", "description"}
        else:
            allowed = {"status"}
        data = {k: v for k, v in request.data.items() if k in allowed}
        serializer = self.get_serializer(item, data=data, partial=True)
        serializer.is_valid(raise_exception=True)

        old_status = item.status
        new_status = serializer.validated_data.get("status", old_status)
        extra = {}
        if new_status in CLOSED and old_status not in CLOSED:
            extra["resolved_at"] = timezone.now()
        elif new_status not in CLOSED:
            extra["resolved_at"] = None
        old_assignee = item.assigned_to_id
        item = serializer.save(**extra)

        if new_status != old_status:
            log_action(user, f"Maintenance {old_status} -> {new_status}", item)
            notify(
                item.resident.student.user,
                "Maintenance update",
                f"Your {item.issue_type.lower()} request is now {item.get_status_display().lower()}.",
                NotificationType.MAINTENANCE,
            )
        if item.assigned_to_id and item.assigned_to_id != old_assignee:
            notify(
                item.assigned_to.user,
                "New maintenance task",
                f"{item.issue_type} in {item.room.room_code}: {item.description[:120]}",
                NotificationType.MAINTENANCE,
            )
        return Response(self.get_serializer(item).data)

    def update(self, request, *args, **kwargs):
        return self.partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        item = self.get_object()
        if not is_management(request.user) and not (is_student(request.user) and item.status == MaintenanceStatus.OPEN):
            return Response({"detail": "You cannot delete this request."}, status=status.HTTP_403_FORBIDDEN)
        log_action(request.user, "Deleted maintenance request", item)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=["get"], permission_classes=[IsManagement])
    def stats(self, request):
        return Response(
            MaintenanceRequest.objects.aggregate(
                total=Count("id"),
                open=Count("id", filter=Q(status=MaintenanceStatus.OPEN)),
                in_progress=Count("id", filter=Q(status=MaintenanceStatus.IN_PROGRESS)),
                resolved=Count("id", filter=Q(status=MaintenanceStatus.RESOLVED)),
                urgent_open=Count("id", filter=Q(priority="URGENT") & ~Q(status__in=CLOSED)),
            )
        )
