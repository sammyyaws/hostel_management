from django.db.models import Count, Prefetch, Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from bookings.models import Allocation
from core.permissions import IsManagement, is_management, is_student
from core.tickets import current_resident
from core.utils import log_action, notify
from notifications.models import NotificationType

from .models import Complaint, ComplaintStatus
from .serializers import ComplaintSerializer

STUDENT_FIELDS = {"category", "title", "description", "priority"}
CLOSED = (ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED)


class ComplaintViewSet(viewsets.ModelViewSet):
    """
    Complaints. Current residents submit and see their own;
    admins and porters see all and update status/priority.

    Filters: ?status=OPEN&category=Plumbing&priority=HIGH&search=tap
    """

    serializer_class = ComplaintSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        qs = Complaint.objects.select_related("resident__student", "raised_by").prefetch_related(
            Prefetch("resident__allocations", queryset=Allocation.objects.select_related("room"))
        )
        user = self.request.user
        if is_student(user):
            qs = qs.filter(resident__student__user=user)
        elif not is_management(user):
            return qs.none()
        params = self.request.query_params
        if params.get("status"):
            wanted = params["status"].upper().replace(" ", "_")
            qs = qs.filter(status=ComplaintStatus.OPEN if wanted == "PENDING" else wanted)
        if params.get("category"):
            qs = qs.filter(category__iexact=params["category"])
        if params.get("priority"):
            qs = qs.filter(priority=params["priority"].upper())
        if params.get("search"):
            term = params["search"]
            qs = qs.filter(
                Q(title__icontains=term) | Q(description__icontains=term)
                | Q(resident__student__full_name__icontains=term)
            )
        return qs

    def create(self, request, *args, **kwargs):
        if not is_student(request.user):
            return Response({"detail": "Only residents can submit complaints."}, status=status.HTTP_403_FORBIDDEN)
        resident, _ = current_resident(request.user)
        if resident is None:
            return Response(
                {"detail": "Only current residents can submit complaints."}, status=status.HTTP_400_BAD_REQUEST
            )
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = {k: v for k, v in serializer.validated_data.items() if k in STUDENT_FIELDS}
        complaint = Complaint.objects.create(resident=resident, raised_by=request.user, **data)
        log_action(request.user, "Submitted complaint", complaint, complaint.title)
        return Response(self.get_serializer(self.get_queryset().get(pk=complaint.pk)).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        complaint = self.get_object()
        if is_student(request.user):
            if complaint.status != ComplaintStatus.OPEN:
                return Response({"detail": "You can only edit a complaint that is still open."}, status=status.HTTP_400_BAD_REQUEST)
            allowed = STUDENT_FIELDS
        else:
            allowed = {"status", "priority", "category"}
        data = {k: v for k, v in request.data.items() if k in allowed}
        serializer = self.get_serializer(complaint, data=data, partial=True)
        serializer.is_valid(raise_exception=True)

        old_status = complaint.status
        new_status = serializer.validated_data.get("status", old_status)
        extra = {}
        if new_status in CLOSED and old_status not in CLOSED:
            extra["resolved_at"] = timezone.now()
        elif new_status not in CLOSED:
            extra["resolved_at"] = None
        complaint = serializer.save(**extra)

        if new_status != old_status:
            log_action(request.user, f"Complaint {old_status} -> {new_status}", complaint)
            notify(
                complaint.raised_by,
                "Complaint update",
                f'Your complaint "{complaint.title}" is now {complaint.get_status_display().lower()}.',
                NotificationType.COMPLAINT,
            )
        return Response(self.get_serializer(complaint).data)

    def update(self, request, *args, **kwargs):
        return self.partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        complaint = self.get_object()
        if is_student(request.user) and complaint.status != ComplaintStatus.OPEN:
            return Response({"detail": "Only open complaints can be withdrawn."}, status=status.HTTP_400_BAD_REQUEST)
        log_action(request.user, "Deleted complaint", complaint, complaint.title)
        complaint.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=["get"], permission_classes=[IsManagement])
    def stats(self, request):
        return Response(
            Complaint.objects.aggregate(
                total=Count("id"),
                open=Count("id", filter=Q(status=ComplaintStatus.OPEN)),
                in_progress=Count("id", filter=Q(status=ComplaintStatus.IN_PROGRESS)),
                resolved=Count("id", filter=Q(status=ComplaintStatus.RESOLVED)),
                closed=Count("id", filter=Q(status=ComplaintStatus.CLOSED)),
            )
        )
