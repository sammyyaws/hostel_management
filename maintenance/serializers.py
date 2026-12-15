from rest_framework import serializers

from accounts.models import Staff
from hostels.models import Room
from residents.models import Resident

from .models import MaintenanceRequest


class MaintenanceRequestSerializer(serializers.ModelSerializer):
    room = serializers.PrimaryKeyRelatedField(queryset=Room.objects.all(), required=False)
    resident = serializers.PrimaryKeyRelatedField(queryset=Resident.objects.all(), required=False)
    assigned_to = serializers.PrimaryKeyRelatedField(queryset=Staff.objects.all(), required=False, allow_null=True)
    room_code = serializers.CharField(source="room.room_code", read_only=True)
    block = serializers.CharField(source="room.block", read_only=True)
    resident_name = serializers.CharField(source="resident.student.full_name", read_only=True)
    assigned_to_name = serializers.CharField(source="assigned_to.full_name", read_only=True, default=None)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    priority_display = serializers.CharField(source="get_priority_display", read_only=True)

    class Meta:
        model = MaintenanceRequest
        fields = [
            "id", "room", "room_code", "block", "resident", "resident_name",
            "issue_type", "description", "priority", "priority_display",
            "status", "status_display", "assigned_to", "assigned_to_name",
            "created_at", "resolved_at",
        ]
        read_only_fields = ["id", "created_at", "resolved_at"]
