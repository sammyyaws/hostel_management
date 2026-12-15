from rest_framework import serializers

from .models import AuditLog, Report
from .services import REPORT_TYPES


class ReportSerializer(serializers.ModelSerializer):
    report_type = serializers.ChoiceField(choices=[(t, t.title()) for t in REPORT_TYPES])
    start_date = serializers.DateField(write_only=True, required=False)
    end_date = serializers.DateField(write_only=True, required=False)
    period = serializers.SerializerMethodField()
    created_by_email = serializers.EmailField(source="created_by.email", read_only=True, default=None)

    class Meta:
        model = Report
        fields = [
            "id", "title", "report_type", "start_date", "end_date", "period",
            "parameters", "data", "created_by_email", "generated_at",
        ]
        read_only_fields = ["id", "parameters", "data", "created_by_email", "generated_at"]

    def get_period(self, obj):
        params = obj.parameters or {}
        if params.get("start_date") and params.get("end_date"):
            return f'{params["start_date"]} to {params["end_date"]}'
        return "Snapshot"

    def validate(self, attrs):
        start, end = attrs.get("start_date"), attrs.get("end_date")
        if bool(start) != bool(end):
            raise serializers.ValidationError("Give both start_date and end_date, or neither.")
        if start and end and start > end:
            raise serializers.ValidationError({"end_date": "End date must be on or after the start date."})
        return attrs


class ReportListSerializer(ReportSerializer):
    class Meta(ReportSerializer.Meta):
        fields = [f for f in ReportSerializer.Meta.fields if f != "data"]


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(source="actor.email", read_only=True, default=None)

    class Meta:
        model = AuditLog
        fields = ["id", "actor_email", "action", "entity_type", "entity_id", "details", "created_at"]
