from collections import Counter
from datetime import datetime, time
from decimal import Decimal

from django.db.models import Count, Q, Sum
from django.utils import timezone

from bookings.models import Allocation, AllocationStatus, Booking, BookingStatus
from complaints.models import Complaint
from hostels.models import Room, RoomStatus
from hostels.services import bed_availability, beds_with_occupancy
from maintenance.models import MaintenanceRequest
from payments.models import Payment, PaymentStatus
from residents.models import Resident, ResidentStatus

REPORT_TYPES = ("OCCUPANCY", "FINANCIAL", "RESIDENTS", "COMPLAINTS")


from core.utils import money as _money


def _range(start, end):
    tz = timezone.get_current_timezone()
    return (
        timezone.make_aware(datetime.combine(start, time.min), tz),
        timezone.make_aware(datetime.combine(end, time.max), tz),
    )


def occupancy():
    from hostels.models import RoomBed

    beds = list(beds_with_occupancy(RoomBed.objects.select_related("room")))
    counts = Counter()
    by_block = {}
    for bed in beds:
        state = "Maintenance" if bed.room.status == RoomStatus.MAINTENANCE and bed_availability(bed) == "Available" else bed_availability(bed)
        counts[state] += 1
        block = bed.room.block or "Unassigned"
        by_block.setdefault(block, Counter())[state] += 1
    total = len(beds)
    occupied = counts["Occupied"]
    return {
        "total_rooms": Room.objects.count(),
        "published_rooms": Room.objects.filter(published=True).count(),
        "rooms_in_maintenance": Room.objects.filter(status=RoomStatus.MAINTENANCE).count(),
        "total_beds": total,
        "occupied_beds": occupied,
        "reserved_beds": counts["Reserved"],
        "available_beds": counts["Available"],
        "maintenance_beds": counts["Maintenance"],
        "occupancy_rate": round(occupied / total * 100, 1) if total else 0,
        "by_block": [
            {
                "block": block,
                "total_beds": sum(c.values()),
                "occupied": c["Occupied"],
                "reserved": c["Reserved"],
                "available": c["Available"],
                "maintenance": c["Maintenance"],
            }
            for block, c in sorted(by_block.items())
        ],
    }


def financial(start=None, end=None):
    payments = Payment.objects.all()
    if start and end:
        lo, hi = _range(start, end)
        payments = payments.filter(created_at__range=(lo, hi))
    totals = payments.aggregate(
        verified=Sum("amount", filter=Q(status=PaymentStatus.VERIFIED)),
        pending=Sum("amount", filter=Q(status=PaymentStatus.PENDING)),
        rejected=Sum("amount", filter=Q(status=PaymentStatus.REJECTED)),
        verified_count=Count("id", filter=Q(status=PaymentStatus.VERIFIED)),
        pending_count=Count("id", filter=Q(status=PaymentStatus.PENDING)),
    )
    by_method = (
        payments.filter(status=PaymentStatus.VERIFIED)
        .values("payment_method")
        .annotate(total=Sum("amount"), count=Count("id"))
        .order_by("payment_method")
    )
    confirmed = Booking.objects.filter(status=BookingStatus.CONFIRMED)
    expected = confirmed.aggregate(s=Sum("price"))["s"] or Decimal("0")
    received = Payment.objects.filter(booking__in=confirmed, status=PaymentStatus.VERIFIED).aggregate(s=Sum("amount"))["s"] or Decimal("0")
    return {
        "verified_amount": _money(totals["verified"]),
        "pending_amount": _money(totals["pending"]),
        "rejected_amount": _money(totals["rejected"]),
        "verified_count": totals["verified_count"],
        "pending_count": totals["pending_count"],
        "by_method": [
            {"method": row["payment_method"], "total": _money(row["total"]), "count": row["count"]} for row in by_method
        ],
        "expected_from_current_residents": _money(expected),
        "outstanding_from_current_residents": _money(max(expected - received, Decimal("0"))),
    }


def residents(start=None, end=None):
    qs = Resident.objects.all()
    data = {
        "active": qs.filter(status=ResidentStatus.ACTIVE).count(),
        "pending": qs.filter(status=ResidentStatus.PENDING).count(),
        "checked_out": qs.filter(status=ResidentStatus.CHECKED_OUT).count(),
        "suspended": qs.filter(status=ResidentStatus.SUSPENDED).count(),
        "by_gender": list(
            qs.filter(status=ResidentStatus.ACTIVE).values("student__gender").annotate(count=Count("id")).order_by()
        ),
        "by_block": list(
            Allocation.objects.filter(status=AllocationStatus.ACTIVE)
            .values("room__block")
            .annotate(count=Count("id"))
            .order_by("room__block")
        ),
    }
    if start and end:
        data["checked_in_in_period"] = qs.filter(check_in_date__range=(start, end)).count()
        data["checked_out_in_period"] = qs.filter(check_out_date__range=(start, end)).count()
    return data


def complaints(start=None, end=None):
    c = Complaint.objects.all()
    m = MaintenanceRequest.objects.all()
    if start and end:
        lo, hi = _range(start, end)
        c = c.filter(created_at__range=(lo, hi))
        m = m.filter(created_at__range=(lo, hi))

    def avg_hours(qs):
        done = [(x.resolved_at - x.created_at).total_seconds() / 3600 for x in qs.filter(resolved_at__isnull=False)]
        return round(sum(done) / len(done), 1) if done else None

    return {
        "complaints": {
            "total": c.count(),
            "by_status": list(c.values("status").annotate(count=Count("id")).order_by("status")),
            "by_category": list(c.values("category").annotate(count=Count("id")).order_by("-count")),
            "average_resolution_hours": avg_hours(c),
        },
        "maintenance": {
            "total": m.count(),
            "by_status": list(m.values("status").annotate(count=Count("id")).order_by("status")),
            "by_priority": list(m.values("priority").annotate(count=Count("id")).order_by("priority")),
            "average_resolution_hours": avg_hours(m),
        },
    }


def build_report(report_type, start=None, end=None):
    if report_type == "OCCUPANCY":
        return occupancy()
    if report_type == "FINANCIAL":
        return financial(start, end)
    if report_type == "RESIDENTS":
        return residents(start, end)
    if report_type == "COMPLAINTS":
        return complaints(start, end)
    raise ValueError(report_type)
