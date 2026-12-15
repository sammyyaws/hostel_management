from decimal import Decimal

from rest_framework import serializers

from accounts.models import Student, StudentGender
from hostels.models import RoomBed
from payments.models import PaymentMethod

from .models import Allocation, Booking, BookingStatusHistory, PaymentProof
from .services import payment_summary


class BookingEligibilitySerializer(serializers.Serializer):
    email = serializers.EmailField()
    gender = serializers.ChoiceField(choices=StudentGender.choices)
    room_id = serializers.IntegerField(min_value=1)
    bed_id = serializers.IntegerField(min_value=1)


class PaymentProofSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    reviewed_by_email = serializers.EmailField(source="reviewed_by.email", read_only=True, default=None)

    class Meta:
        model = PaymentProof
        fields = [
            "id", "file_url", "status", "status_display", "review_notes",
            "reviewed_by_email", "reviewed_at", "created_at",
        ]


class BookingStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_email = serializers.EmailField(source="changed_by.email", read_only=True, default=None)

    class Meta:
        model = BookingStatusHistory
        fields = ["id", "previous_status", "new_status", "changed_by_email", "notes", "changed_at"]


class BookingSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.full_name", read_only=True)
    student_number = serializers.CharField(source="student.student_id", read_only=True)
    student_email = serializers.EmailField(source="student.user.email", read_only=True)
    room_code = serializers.CharField(source="room.room_code", read_only=True)
    block = serializers.CharField(source="room.block", read_only=True)
    floor = serializers.CharField(source="room.floor", read_only=True)
    room_type = serializers.CharField(source="room.room_type.name", read_only=True)
    bed_label = serializers.CharField(source="bed.bed_label", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    payment_proofs = PaymentProofSerializer(many=True, read_only=True)
    payment_summary = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            "id", "student", "student_name", "student_number", "student_email",
            "room", "room_code", "block", "floor", "room_type", "bed", "bed_label",
            "price", "status", "status_display", "expires_at",
            "payment_proofs", "payment_summary", "created_at", "updated_at",
        ]

    def get_payment_summary(self, obj):
        return payment_summary(obj)


class BookingDetailSerializer(BookingSerializer):
    status_history = BookingStatusHistorySerializer(many=True, read_only=True)

    class Meta(BookingSerializer.Meta):
        fields = BookingSerializer.Meta.fields + ["status_history"]


class CreateBookingSerializer(serializers.Serializer):
    bed_id = serializers.PrimaryKeyRelatedField(queryset=RoomBed.objects.select_related("room"))


class SubmitPaymentProofSerializer(serializers.Serializer):
    file_url = serializers.URLField(help_text="URL returned by POST /api/uploads/")
    amount = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"))
    payment_method = serializers.ChoiceField(choices=PaymentMethod.choices, default=PaymentMethod.MOBILE_MONEY)
    reference_code = serializers.CharField(max_length=100, required=False, allow_blank=True)


class ReviewSerializer(serializers.Serializer):
    notes = serializers.CharField(required=False, allow_blank=True)


class AllocationSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="resident.student.full_name", read_only=True)
    student_number = serializers.CharField(source="resident.student.student_id", read_only=True)
    student_phone = serializers.CharField(source="resident.student.phone", read_only=True)
    room_code = serializers.CharField(source="room.room_code", read_only=True)
    block = serializers.CharField(source="room.block", read_only=True)
    floor = serializers.CharField(source="room.floor", read_only=True)
    bed_label = serializers.CharField(source="bed.bed_label", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    allocated_by_email = serializers.EmailField(source="allocated_by.email", read_only=True, default=None)
    check_in_date = serializers.DateField(source="resident.check_in_date", read_only=True)

    class Meta:
        model = Allocation
        fields = [
            "id", "booking", "resident", "student_name", "student_number", "student_phone",
            "room", "room_code", "block", "floor", "bed", "bed_label",
            "status", "status_display", "allocation_date", "check_in_date",
            "allocated_by_email", "notes",
        ]


class CreateAllocationSerializer(serializers.Serializer):
    student = serializers.PrimaryKeyRelatedField(queryset=Student.objects.select_related("user"))
    bed = serializers.PrimaryKeyRelatedField(queryset=RoomBed.objects.select_related("room"))
    start_date = serializers.DateField(required=False)
    notes = serializers.CharField(required=False, allow_blank=True)


class ReallocateSerializer(serializers.Serializer):
    bed = serializers.PrimaryKeyRelatedField(queryset=RoomBed.objects.select_related("room"))
    effective_date = serializers.DateField(required=False)
    notes = serializers.CharField(required=False, allow_blank=True)


class ReleaseAllocationSerializer(serializers.Serializer):
    check_out_date = serializers.DateField(required=False)
    notes = serializers.CharField(required=False, allow_blank=True)
