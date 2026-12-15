from rest_framework import serializers

from .models import Complaint


class ComplaintSerializer(serializers.ModelSerializer):
    resident_name = serializers.CharField(source="resident.student.full_name", read_only=True)
    student_number = serializers.CharField(source="resident.student.student_id", read_only=True)
    room_code = serializers.SerializerMethodField()
    status_display = serializers.SerializerMethodField()
    priority_display = serializers.CharField(source="get_priority_display", read_only=True)
    raised_by_email = serializers.EmailField(source="raised_by.email", read_only=True, default=None)

    class Meta:
        model = Complaint
        fields = [
            "id", "resident", "resident_name", "student_number", "room_code",
            "category", "title", "description", "priority", "priority_display",
            "status", "status_display", "raised_by_email", "created_at", "resolved_at",
        ]
        read_only_fields = ["id", "resident", "raised_by_email", "created_at", "resolved_at"]

    def get_room_code(self, obj):
        allocation = next((a for a in obj.resident.allocations.all() if a.status == "ACTIVE"), None)
        return allocation.room.room_code if allocation else None

    def get_status_display(self, obj):
        # The dashboard calls an open complaint "Pending".
        return "Pending" if obj.status == "OPEN" else obj.get_status_display()
