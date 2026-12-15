from django.db.models import Count, Prefetch, Q
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from bookings.models import Allocation, AllocationStatus
from bookings.serializers import AllocationSerializer, BookingDetailSerializer
from bookings.services import ACTIVE_STATUSES, expire_overdue_bookings, payment_summary
from core.permissions import IsManagement, IsStudent
from core.utils import log_action
from notifications.services import announcements_for

from .models import Resident, ResidentStatus
from .serializers import ResidentSerializer


class ResidentViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """
    Residents (admins and porters). PATCH accepts only `status`
    (ACTIVE or SUSPENDED); check-out happens via /allocations/{id}/release/.

    Filters: ?status=ACTIVE&block=Block A&payment=Outstanding&search=kofi
    """

    serializer_class = ResidentSerializer
    permission_classes = [IsManagement]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        qs = Resident.objects.select_related("student__user").prefetch_related(
            Prefetch(
                "allocations",
                queryset=Allocation.objects.select_related("room", "bed", "booking").prefetch_related("booking__payments"),
            )
        )
        params = self.request.query_params
        if params.get("status"):
            qs = qs.filter(status__in=params["status"].upper().split(","))
        if params.get("block"):
            qs = qs.filter(allocations__status=AllocationStatus.ACTIVE, allocations__room__block__iexact=params["block"])
        if params.get("search"):
            term = params["search"]
            qs = qs.filter(
                Q(student__full_name__icontains=term) | Q(student__student_id__icontains=term)
                | Q(student__phone__icontains=term) | Q(allocations__room__room_code__icontains=term)
            )
        qs = qs.distinct()
        wanted = (params.get("payment") or "").lower()
        if wanted in ("paid", "outstanding"):
            serializer = ResidentSerializer()
            ids = [r.pk for r in qs if (serializer.get_payment(r) or {}).get("label", "").lower() == wanted]
            qs = qs.filter(pk__in=ids)
        return qs

    def partial_update(self, request, *args, **kwargs):
        resident = self.get_object()
        new_status = (request.data.get("status") or "").upper()
        if new_status not in (ResidentStatus.ACTIVE, ResidentStatus.SUSPENDED):
            return Response(
                {"status": "Use ACTIVE or SUSPENDED. To check a resident out, release their allocation."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        resident.status = new_status
        resident.save(update_fields=["status"])
        log_action(request.user, f"Set resident status to {new_status}", resident)
        return Response(self.get_serializer(self.get_queryset().get(pk=resident.pk)).data)

    @action(detail=False, methods=["get"])
    def stats(self, request):
        counts = Resident.objects.aggregate(
            total=Count("id"),
            active=Count("id", filter=Q(status=ResidentStatus.ACTIVE)),
            pending=Count("id", filter=Q(status=ResidentStatus.PENDING)),
            checked_out=Count("id", filter=Q(status=ResidentStatus.CHECKED_OUT)),
            suspended=Count("id", filter=Q(status=ResidentStatus.SUSPENDED)),
        )
        serializer = ResidentSerializer()
        active = self.get_queryset().filter(status=ResidentStatus.ACTIVE)
        counts["outstanding_payments"] = sum(
            1 for r in active if (serializer.get_payment(r) or {}).get("label") == "Outstanding"
        )
        return Response(counts)


class StudentDashboardView(APIView):
    """
    Everything the student dashboard needs in one call:
    profile, current booking, accommodation, payment summary,
    latest announcements and unread notification count.
    """

    permission_classes = [IsStudent]

    def get(self, request):
        expire_overdue_bookings()
        student = request.user.student

        booking = (
            student.bookings.filter(status__in=ACTIVE_STATUSES)
            .select_related("room__room_type", "bed", "student__user")
            .prefetch_related("payment_proofs", "payments", "status_history")
            .first()
        )
        allocation = (
            Allocation.objects.filter(resident__student=student, status=AllocationStatus.ACTIVE)
            .select_related("resident__student", "room", "bed", "booking", "allocated_by")
            .first()
        )
        accommodation = None
        if allocation:
            accommodation = AllocationSerializer(allocation).data
            accommodation["status_display"] = "Active"
        elif booking:
            accommodation = {
                "room_code": booking.room.room_code,
                "block": booking.room.block,
                "floor": booking.room.floor,
                "bed_label": booking.bed.bed_label,
                "status_display": "Pending",
            }

        announcements = announcements_for(request.user)[:5]

        return Response(
            {
                "profile": {
                    "full_name": student.full_name,
                    "student_id": student.student_id,
                    "email": request.user.email,
                    "gender": student.gender,
                },
                "booking": BookingDetailSerializer(booking).data if booking else None,
                "accommodation": accommodation,
                "payment": payment_summary(booking),
                "announcements": [
                    {"id": a.id, "title": a.title, "message": a.message, "published_at": a.published_at}
                    for a in announcements
                ],
                "unread_notifications": request.user.notifications.filter(is_read=False).count(),
            }
        )
