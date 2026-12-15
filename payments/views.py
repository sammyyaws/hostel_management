from decimal import Decimal

from django.db.models import Count, Q, Sum
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from bookings import services as booking_services
from bookings.models import BookingStatus
from bookings.serializers import ReviewSerializer
from core.permissions import IsManagement, is_management, is_student
from core.utils import log_action, money

from .models import Payment, PaymentStatus
from .serializers import PaymentSerializer, RecordPaymentSerializer


class PaymentViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    """
    Payments. Students see their own; admins and porters see all,
    record office payments, and verify or reject uploaded payments.

    POST /payments/{id}/verify/  confirms the booking when its proof is under review
    POST /payments/{id}/reject/  rejects the proof; the student may upload again
    GET  /payments/stats/        totals for the payments dashboard

    Filters: ?status=PENDING&method=MOBILE_MONEY&booking=4&search=kofi
    """

    serializer_class = PaymentSerializer

    def get_queryset(self):
        qs = Payment.objects.select_related(
            "booking__student__user", "booking__room", "booking__bed", "verified_by"
        )
        user = self.request.user
        if is_student(user):
            qs = qs.filter(booking__student__user=user)
        elif not is_management(user):
            return qs.none()

        params = self.request.query_params
        if params.get("status"):
            wanted = params["status"].upper()
            qs = qs.filter(status=PaymentStatus.VERIFIED if wanted == "CONFIRMED" else wanted)
        if params.get("method"):
            qs = qs.filter(payment_method=params["method"].upper())
        if params.get("booking"):
            qs = qs.filter(booking_id=params["booking"])
        if params.get("search"):
            term = params["search"]
            qs = qs.filter(
                Q(booking__student__full_name__icontains=term)
                | Q(booking__student__student_id__icontains=term)
                | Q(reference_code__icontains=term)
            )
        return qs

    def create(self, request, *args, **kwargs):
        if not is_management(request.user):
            return Response(
                {"detail": "Students submit payments through their booking's payment-proof upload."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = RecordPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = serializer.validated_data["booking"]
        resident = booking.allocations.select_related("resident").first()
        payment = serializer.save(
            status=PaymentStatus.VERIFIED,
            verified_by=request.user,
            paid_at=serializer.validated_data.get("paid_at") or timezone.now(),
            resident=resident.resident if resident else None,
        )
        log_action(request.user, "Recorded payment", payment, f"{payment.amount}")
        return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)

    def _respond(self, payment):
        return Response(PaymentSerializer(self.get_queryset().get(pk=payment.pk)).data)

    @action(detail=True, methods=["post"], permission_classes=[IsManagement])
    def verify(self, request, pk=None):
        payment = self.get_object()
        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        notes = serializer.validated_data.get("notes") or None
        if payment.status != PaymentStatus.PENDING:
            return Response({"detail": "This payment has already been reviewed."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            if payment.booking.status == BookingStatus.PAYMENT_PROOF_SUBMITTED:
                booking_services.confirm_booking(payment.booking, request.user, notes)
            else:
                payment.status = PaymentStatus.VERIFIED
                payment.verified_by = request.user
                payment.save(update_fields=["status", "verified_by"])
                log_action(request.user, "Verified payment", payment, notes)
        except booking_services.BookingError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return self._respond(payment)

    @action(detail=True, methods=["post"], permission_classes=[IsManagement])
    def reject(self, request, pk=None):
        payment = self.get_object()
        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        notes = serializer.validated_data.get("notes") or None
        if payment.status != PaymentStatus.PENDING:
            return Response({"detail": "This payment has already been reviewed."}, status=status.HTTP_400_BAD_REQUEST)
        if payment.booking.status == BookingStatus.PAYMENT_PROOF_SUBMITTED:
            booking_services.reject_payment_proof(payment.booking, request.user, notes)
        else:
            payment.status = PaymentStatus.REJECTED
            payment.verified_by = request.user
            payment.save(update_fields=["status", "verified_by"])
            log_action(request.user, "Rejected payment", payment, notes)
        return self._respond(payment)

    @action(detail=False, methods=["get"], permission_classes=[IsManagement])
    def stats(self, request):
        qs = Payment.objects.all()
        totals = qs.aggregate(
            verified_amount=Sum("amount", filter=Q(status=PaymentStatus.VERIFIED)),
            pending_amount=Sum("amount", filter=Q(status=PaymentStatus.PENDING)),
            verified_count=Count("id", filter=Q(status=PaymentStatus.VERIFIED)),
            pending_count=Count("id", filter=Q(status=PaymentStatus.PENDING)),
            rejected_count=Count("id", filter=Q(status=PaymentStatus.REJECTED)),
        )
        for key in ("verified_amount", "pending_amount"):
            totals[key] = money(totals[key])
        totals["total_count"] = qs.count()
        return Response(totals)
