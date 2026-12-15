"""Shared helpers for resident-raised tickets (complaints and maintenance)."""
from bookings.models import Allocation, AllocationStatus
from residents.models import Resident, ResidentStatus


def current_resident(user):
    """The student's active resident record and current allocation, or (None, None)."""
    resident = (
        Resident.objects.filter(student__user=user, status=ResidentStatus.ACTIVE)
        .order_by("-created_at")
        .first()
    )
    if resident is None:
        return None, None
    allocation = (
        Allocation.objects.filter(resident=resident, status=AllocationStatus.ACTIVE)
        .select_related("room")
        .first()
    )
    return resident, allocation
