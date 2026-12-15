from rest_framework import serializers

from bookings.models import AllocationStatus
from bookings.services import payment_summary

from .models import Resident, ResidentStatus

STATUS_LABELS = {
    ResidentStatus.ACTIVE: "Active",
    ResidentStatus.PENDING: "Pending",
    ResidentStatus.CHECKED_OUT: "Inactive",
    ResidentStatus.SUSPENDED: "Suspended",
}


class ResidentSerializer(serializers.ModelSerializer):
    student = serializers.PrimaryKeyRelatedField(read_only=True)
    full_name = serializers.CharField(source="student.full_name", read_only=True)
    student_number = serializers.CharField(source="student.student_id", read_only=True)
    email = serializers.EmailField(source="student.user.email", read_only=True)
    phone = serializers.CharField(source="student.phone", read_only=True)
    gender = serializers.CharField(source="student.gender", read_only=True)
    program = serializers.CharField(source="student.program", read_only=True)
    emergency_contact = serializers.CharField(source="student.emergency_contact", read_only=True)
    status_display = serializers.SerializerMethodField()
    allocation = serializers.SerializerMethodField()
    payment = serializers.SerializerMethodField()

    class Meta:
        model = Resident
        fields = [
            "id", "student", "full_name", "student_number", "email", "phone", "gender",
            "program", "emergency_contact", "check_in_date", "check_out_date",
            "status", "status_display", "allocation", "payment", "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def _active_allocation(self, obj):
        if not hasattr(obj, "_active_allocation"):
            obj._active_allocation = next(
                (a for a in obj.allocations.all() if a.status == AllocationStatus.ACTIVE), None
            )
        return obj._active_allocation

    def get_status_display(self, obj):
        return STATUS_LABELS.get(obj.status, obj.status)

    def get_allocation(self, obj):
        allocation = self._active_allocation(obj)
        if allocation is None:
            return None
        return {
            "id": allocation.id,
            "room": allocation.room_id,
            "room_code": allocation.room.room_code,
            "block": allocation.room.block,
            "floor": allocation.room.floor,
            "bed": allocation.bed_id,
            "bed_label": allocation.bed.bed_label,
            "allocation_date": allocation.allocation_date,
        }

    def get_payment(self, obj):
        allocation = self._active_allocation(obj)
        summary = payment_summary(allocation.booking) if allocation else None
        if summary is None:
            return None
        # Residents table shows Paid | Outstanding.
        summary["label"] = "Paid" if summary["status"] == "Paid" else "Outstanding"
        return summary
