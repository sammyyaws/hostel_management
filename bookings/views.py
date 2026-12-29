from django.contrib.auth import get_user_model
from django.db.models import Q
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Student
from core.permissions import IsManagement, IsStudent, is_management, is_student
from hostels.models import Room, RoomBed

from . import services
from .models import Allocation, Booking
from .serializers import (
    AllocationSerializer,
    BookingDetailSerializer,
    BookingEligibilitySerializer,
    BookingSerializer,
    CreateAllocationSerializer,
    CreateBookingSerializer,
    ReallocateSerializer,
    ReleaseAllocationSerializer,
    ReviewSerializer,
    SubmitPaymentProofSerializer,
)

User = get_user_model()


def error(message, code=status.HTTP_400_BAD_REQUEST):
    return Response({"detail": message}, status=code)


class BookingEligibilityView(APIView):
    """
    Public check before sign-in: can this email/gender book this bed?
    Returns whether the account exists so the frontend can send the
    visitor to login or signup.
    """

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "eligibility"

    def post(self, request):
        serializer = BookingEligibilitySerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                {
                    "eligible": False,
                    "message": "Please check the submitted details.",
                    "errors": serializer.errors,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        services.expire_overdue_bookings()

        email = serializer.validated_data["email"].strip().lower()
        selected_gender = serializer.validated_data["gender"]
        room_id = serializer.validated_data["room_id"]
        bed_id = serializer.validated_data["bed_id"]

        user = User.objects.filter(email__iexact=email).first()
        exists = user is not None

        def answer(eligible, message):
            return Response({"exists": exists, "eligible": eligible, "message": message})

        # For an existing account, use the gender saved on its student profile.
        if user:
            student = Student.objects.filter(user=user).first()
            if not student:
                return answer(False, "This email belongs to an account without a student profile. Please sign in for assistance.")
            if student.gender:
                selected_gender = student.gender
            if services.active_booking_for(student):
                return answer(False, "This account already has an active booking. Sign in to view it.")

        room = Room.objects.filter(pk=room_id, published=True).first()
        if not room:
            return answer(False, "This room is not available for booking.")

        bed = RoomBed.objects.filter(pk=bed_id, room=room).select_related("room").first()
        if not bed:
            return answer(False, "This bed is no longer available. Please select another bed.")

        problem = services.bed_problem(bed) or services.room_gender_problem(room, selected_gender)
        if problem:
            return answer(False, problem)

        return answer(True, "You can continue with this room selection.")


class BookingViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    """
    Students: create a booking for a bed, see their own bookings,
    upload payment proof, cancel while pending.
    Admins/porters: see all bookings, confirm, reject, reject a proof.

    Filters: ?status=PENDING_PAYMENT&search=john
    """

    def get_serializer_class(self):
        if self.action == "retrieve":
            return BookingDetailSerializer
        return BookingSerializer

    def get_queryset(self):
        qs = Booking.objects.select_related(
            "student__user", "room__room_type", "bed"
        ).prefetch_related("payment_proofs__reviewed_by", "payments", "status_history__changed_by")
        user = self.request.user
        if is_management(user):
            pass
        elif is_student(user):
            qs = qs.filter(student__user=user)
        else:
            return qs.none()

        params = self.request.query_params
        if params.get("status"):
            qs = qs.filter(status__in=params["status"].upper().split(","))
        if params.get("search") and is_management(user):
            term = params["search"]
            qs = qs.filter(
                Q(student__full_name__icontains=term) | Q(student__student_id__icontains=term)
                | Q(room__room_code__icontains=term) | Q(student__user__email__icontains=term)
            )
        return qs

    def list(self, request, *args, **kwargs):
        services.expire_overdue_bookings()
        return super().list(request, *args, **kwargs)

    def create(self, request, *args, **kwargs):
        if not is_student(request.user):
            return error("Only students can book. Staff should use allocations.", status.HTTP_403_FORBIDDEN)
        student = getattr(request.user, "student", None)
        if student is None:
            return error("Your account has no student profile.")
        serializer = CreateBookingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            booking = services.create_booking(student, serializer.validated_data["bed_id"], request.user)
        except services.BookingError as exc:
            return error(str(exc))
        return Response(BookingDetailSerializer(booking).data, status=status.HTTP_201_CREATED)

    def _respond(self, booking, code=status.HTTP_200_OK):
        return Response(BookingDetailSerializer(self.get_queryset().get(pk=booking.pk)).data, status=code)

    @action(detail=False, methods=["get"], permission_classes=[IsStudent])
    def current(self, request):
        """The student's active booking, or 404."""
        services.expire_overdue_bookings()
        booking = self.get_queryset().filter(status__in=services.ACTIVE_STATUSES).first()
        if booking is None:
            return error("You have no active booking.", status.HTTP_404_NOT_FOUND)
        return Response(BookingDetailSerializer(booking).data)

    @action(detail=True, methods=["post"], url_path="payment-proof", permission_classes=[IsStudent])
    def payment_proof(self, request, pk=None):
        booking = self.get_object()
        serializer = SubmitPaymentProofSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            services.submit_payment_proof(booking, request.user, **serializer.validated_data)
        except services.BookingError as exc:
            return error(str(exc))
        return self._respond(booking)

    @action(detail=True, methods=["post"], permission_classes=[IsStudent])
    def cancel(self, request, pk=None):
        booking = self.get_object()
        try:
            services.cancel_booking(booking, request.user)
        except services.BookingError as exc:
            return error(str(exc))
        return self._respond(booking)

    def _review(self, request, func):
        booking = self.get_object()
        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            func(booking, request.user, serializer.validated_data.get("notes") or None)
        except services.BookingError as exc:
            return error(str(exc))
        return self._respond(booking)

    @action(detail=True, methods=["post"], permission_classes=[IsManagement])
    def confirm(self, request, pk=None):
        """Verify payment, confirm the booking and allocate the bed."""
        return self._review(request, services.confirm_booking)

    @action(detail=True, methods=["post"], permission_classes=[IsManagement])
    def reject(self, request, pk=None):
        """Reject the booking entirely and free the bed."""
        return self._review(request, services.reject_booking)

    @action(detail=True, methods=["post"], url_path="reject-proof", permission_classes=[IsManagement])
    def reject_proof(self, request, pk=None):
        """Reject the uploaded proof; the student may upload a new one."""
        return self._review(request, services.reject_payment_proof)


class AllocationViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """
    Bed allocations (admins and porters).

    POST /allocations/                 allocate a bed directly {student, bed, start_date?, notes?}
    POST /allocations/{id}/reallocate/ move to another bed {bed, effective_date?, notes?}
    POST /allocations/{id}/release/    check the resident out {check_out_date?, notes?}
    POST /allocations/{id}/cancel/     cancel the allocation {notes?}

    Filters: ?status=ACTIVE&block=Block A&room=3&search=kofi
    """

    serializer_class = AllocationSerializer
    permission_classes = [IsManagement]

    def get_queryset(self):
        qs = Allocation.objects.select_related("resident__student", "room", "bed", "allocated_by", "booking")
        params = self.request.query_params
        if params.get("status"):
            qs = qs.filter(status__in=params["status"].upper().split(","))
        if params.get("block"):
            qs = qs.filter(room__block__iexact=params["block"])
        if params.get("room"):
            qs = qs.filter(room_id=params["room"])
        if params.get("search"):
            term = params["search"]
            qs = qs.filter(
                Q(resident__student__full_name__icontains=term)
                | Q(resident__student__student_id__icontains=term)
                | Q(room__room_code__icontains=term)
            )
        return qs

    def _respond(self, allocation, code=status.HTTP_200_OK):
        return Response(AllocationSerializer(self.get_queryset().get(pk=allocation.pk)).data, status=code)

    def create(self, request):
        serializer = CreateAllocationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            allocation = services.allocate_directly(
                data["student"], data["bed"], request.user, data.get("start_date"), data.get("notes") or None
            )
        except services.BookingError as exc:
            return error(str(exc))
        return self._respond(allocation, status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def reallocate(self, request, pk=None):
        allocation = self.get_object()
        serializer = ReallocateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            new_allocation = services.reallocate(
                allocation, data["bed"], request.user, data.get("effective_date"), data.get("notes") or None
            )
        except services.BookingError as exc:
            return error(str(exc))
        return self._respond(new_allocation)

    @action(detail=True, methods=["post"])
    def release(self, request, pk=None):
        return self._release(request, cancelled=False)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        return self._release(request, cancelled=True)

    def _release(self, request, cancelled):
        allocation = self.get_object()
        serializer = ReleaseAllocationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            services.release_allocation(
                allocation, request.user, data.get("check_out_date"), data.get("notes") or None, cancelled
            )
        except services.BookingError as exc:
            return error(str(exc))
        return self._respond(allocation)
