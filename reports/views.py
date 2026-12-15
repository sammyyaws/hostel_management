from django.utils import timezone
from rest_framework import mixins, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from complaints.models import Complaint, ComplaintStatus
from core.permissions import IsAdmin, IsManagement
from core.utils import log_action
from maintenance.models import MaintenanceRequest, MaintenanceStatus
from residents.models import Resident, ResidentStatus

from . import services
from .models import AuditLog, Report
from .serializers import AuditLogSerializer, ReportListSerializer, ReportSerializer


class DashboardView(APIView):
    """Figures for the admin and porter dashboards."""

    permission_classes = [IsManagement]

    def get(self, request):
        recent = AuditLog.objects.select_related("actor")[:10]
        return Response(
            {
                "occupancy": services.occupancy(),
                "finance": services.financial(),
                "residents": {
                    "active": Resident.objects.filter(status=ResidentStatus.ACTIVE).count(),
                },
                "open_complaints": Complaint.objects.filter(
                    status__in=[ComplaintStatus.OPEN, ComplaintStatus.IN_PROGRESS]
                ).count(),
                "open_maintenance": MaintenanceRequest.objects.filter(
                    status__in=[MaintenanceStatus.OPEN, MaintenanceStatus.IN_PROGRESS]
                ).count(),
                "recent_activity": AuditLogSerializer(recent, many=True).data,
                "generated_at": timezone.now(),
            }
        )


class ReportViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin,
                    mixins.DestroyModelMixin, viewsets.GenericViewSet):
    """
    Saved reports (admins). POST {title, report_type, start_date?, end_date?}
    computes the figures now and stores them, so the report does not change later.
    report_type: OCCUPANCY | FINANCIAL | RESIDENTS | COMPLAINTS

    Filters: ?report_type=FINANCIAL
    """

    permission_classes = [IsAdmin]

    def get_serializer_class(self):
        return ReportListSerializer if self.action == "list" else ReportSerializer

    def get_queryset(self):
        qs = Report.objects.select_related("created_by")
        if self.request.query_params.get("report_type"):
            qs = qs.filter(report_type=self.request.query_params["report_type"].upper())
        return qs

    def perform_create(self, serializer):
        start = serializer.validated_data.pop("start_date", None)
        end = serializer.validated_data.pop("end_date", None)
        report_type = serializer.validated_data["report_type"]
        params = {"start_date": str(start), "end_date": str(end)} if start else {}
        report = serializer.save(
            created_by=self.request.user,
            parameters=params,
            data=services.build_report(report_type, start, end),
        )
        log_action(self.request.user, "Generated report", report, report.title)


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Audit trail (admins). Filters: ?entity_type=Booking&entity_id=4&actor=3
    """

    serializer_class = AuditLogSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        qs = AuditLog.objects.select_related("actor")
        params = self.request.query_params
        if params.get("entity_type"):
            qs = qs.filter(entity_type__iexact=params["entity_type"])
        if params.get("entity_id"):
            qs = qs.filter(entity_id=params["entity_id"])
        if params.get("actor"):
            qs = qs.filter(actor_id=params["actor"])
        return qs

    def list(self, request, *args, **kwargs):
        rows = self.get_queryset()[:500]
        return Response(self.get_serializer(rows, many=True).data)
