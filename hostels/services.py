from django.conf import settings
from django.db.models import Exists, OuterRef

from .models import Hostel, HostelStatus, Room, RoomBed, RoomBedStatus, RoomStatus

ACTIVE_BOOKING_STATUSES = ["PENDING_PAYMENT", "PAYMENT_PROOF_SUBMITTED", "CONFIRMED"]
HOLDING_BOOKING_STATUSES = ["PENDING_PAYMENT", "PAYMENT_PROOF_SUBMITTED"]


def default_hostel():
    """The frontend manages a single hostel; create it on first use."""
    hostel = Hostel.objects.filter(status=HostelStatus.ACTIVE).order_by("id").first()
    if hostel is None:
        hostel = Hostel.objects.create(name=settings.HOSTEL_NAME, address="")
    return hostel


def beds_with_occupancy(queryset=None):
    """Annotate beds with whether they are held by a booking or an active allocation."""
    from bookings.models import Allocation, AllocationStatus, Booking

    queryset = queryset if queryset is not None else RoomBed.objects.all()
    return queryset.annotate(
        has_allocation=Exists(
            Allocation.objects.filter(bed=OuterRef("pk"), status=AllocationStatus.ACTIVE)
        ),
        has_hold=Exists(
            Booking.objects.filter(bed=OuterRef("pk"), status__in=HOLDING_BOOKING_STATUSES)
        ),
        has_confirmed=Exists(
            Booking.objects.filter(bed=OuterRef("pk"), status="CONFIRMED")
        ),
    )


def bed_availability(bed):
    """
    One of: Available, Reserved, Occupied, Maintenance.
    Works on annotated beds (fast) or plain beds (queries).
    """
    if bed.status == RoomBedStatus.MAINTENANCE:
        return "Maintenance"

    if hasattr(bed, "has_allocation"):
        allocated, hold, confirmed = bed.has_allocation, bed.has_hold, bed.has_confirmed
    else:
        allocated = bed.allocations.filter(status="ACTIVE").exists()
        hold = bed.bookings.filter(status__in=HOLDING_BOOKING_STATUSES).exists()
        confirmed = bed.bookings.filter(status="CONFIRMED").exists()

    if bed.status == RoomBedStatus.OCCUPIED or allocated or confirmed:
        return "Occupied"
    if hold:
        return "Reserved"
    return "Available"


def bed_is_bookable(bed):
    return bed.room.status != RoomStatus.MAINTENANCE and bed_availability(bed) == "Available"


def refresh_room_status(room):
    """Keep Room.status in step with its beds (maintenance is set by hand and left alone)."""
    if room.status == RoomStatus.MAINTENANCE:
        return
    beds = list(beds_with_occupancy(room.beds.all()))
    free = [b for b in beds if bed_availability(b) == "Available"]
    new_status = RoomStatus.AVAILABLE if free else RoomStatus.OCCUPIED
    if beds and room.status != new_status:
        room.status = new_status
        room.save(update_fields=["status", "updated_at"])


def bed_label(number):
    return f"Bed {number:02d}"


def sync_beds_to_capacity(room):
    """
    Create missing beds when capacity grows; remove unused beds when it shrinks.
    Raises ValueError if beds that are in use would have to be removed.
    """
    beds = list(room.beds.order_by("id"))
    if len(beds) < room.capacity:
        used = {b.bed_label for b in beds}
        number = 1
        while len(beds) < room.capacity:
            label = bed_label(number)
            if label not in used:
                beds.append(RoomBed.objects.create(room=room, bed_label=label))
                used.add(label)
            number += 1
        return

    excess = len(beds) - room.capacity
    if excess <= 0:
        return
    removable = [
        b for b in reversed(beds)
        if not b.bookings.exists() and not b.allocations.exists() and b.status != RoomBedStatus.OCCUPIED
    ][:excess]
    if len(removable) < excess:
        raise ValueError(
            "Capacity cannot be reduced: some beds have bookings or residents. "
            "Release them first or set those beds to maintenance."
        )
    RoomBed.objects.filter(pk__in=[b.pk for b in removable]).delete()
