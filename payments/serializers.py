from decimal import Decimal

from rest_framework import serializers

from bookings.models import Booking

from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="booking.student.full_name", read_only=True)
    student_number = serializers.CharField(source="booking.student.student_id", read_only=True)
    room_code = serializers.CharField(source="booking.room.room_code", read_only=True)
    bed_label = serializers.CharField(source="booking.bed.bed_label", read_only=True)
    booking_status = serializers.CharField(source="booking.status", read_only=True)
    booking_price = serializers.DecimalField(source="booking.price", max_digits=10, decimal_places=2, read_only=True)
    payment_method_display = serializers.CharField(source="get_payment_method_display", read_only=True)
    status_display = serializers.SerializerMethodField()
    verified_by_email = serializers.EmailField(source="verified_by.email", read_only=True, default=None)

    class Meta:
        model = Payment
        fields = [
            "id", "booking", "booking_status", "booking_price", "resident",
            "student_name", "student_number", "room_code", "bed_label",
            "amount", "payment_method", "payment_method_display", "reference_code",
            "paid_at", "status", "status_display", "receipt_url", "verified_by_email", "created_at",
        ]
        read_only_fields = ["id", "resident", "status", "verified_by_email", "created_at"]

    def get_status_display(self, obj):
        # The dashboard says "Confirmed" for verified payments.
        return {"PENDING": "Pending", "VERIFIED": "Confirmed", "REJECTED": "Rejected"}.get(obj.status, obj.status)


class RecordPaymentSerializer(serializers.ModelSerializer):
    """Staff recording a payment received at the office (recorded as verified)."""

    booking = serializers.PrimaryKeyRelatedField(queryset=Booking.objects.all())
    amount = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"))

    class Meta:
        model = Payment
        fields = ["booking", "amount", "payment_method", "reference_code", "paid_at", "receipt_url"]
