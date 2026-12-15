"""
Booking lifecycle. Every state change goes through here so the rules
(one active booking per bed, gender, room/bed status, history, notifications)
are enforced in one place.

    PENDING_PAYMENT --proof--> PAYMENT_PROOF_SUBMITTED --confirm--> CONFIRMED --release--> COMPLETED
          |                         |  (proof rejected: back to PENDING_PAYMENT)
          |--hold runs out--> EXPIRED
          |--student cancels--> CANCELLED
          `--admin rejects (either pending state)--> REJECTED
"""
from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import Sum
from django.utils import timezone

from core.utils import log_action, money, notify
from hostels.models import RoomBedStatus, RoomGender, RoomStatus
from hostels.services import bed_availability, refresh_room_status
from notifications.models import NotificationType
from payments.models import Payment, PaymentStatus
from residents.models import Resident, ResidentStatus

from .models import (
    Allocation,
    AllocationStatus,
    Booking,
    BookingStatus,
    BookingStatusHistory,
    PaymentProof,
    PaymentProofStatus,
)

ACTIVE_STATUSES = [
    BookingStatus.PENDING_PAYMENT,
    BookingStatus.PAYMENT_PROOF_SUBMITTED,
    BookingStatus.CONFIRMED,
]


class BookingError(Exception):
    """A rule was broken; the message is safe to show to the user."""


def _set_status(booking, new_status, by=None, notes=None):
    previous = booking.status
    booking.status = new_status
    booking.save(update_fields=["status", "updated_at", "expires_at", "room", "bed"])
    BookingStatusHistory.objects.create(
        booking=booking,
        previous_status=previous,
        new_status=new_status,
        changed_by=by if by and by.is_authenticated else None,
        notes=notes,
    )


def hold_deadline():
    return timezone.now() + timedelta(hours=settings.BOOKING_HOLD_HOURS)


def expire_overdue_bookings():
    """Release beds whose payment window has passed. Safe to call often."""
    overdue = Booking.objects.filter(
        status=BookingStatus.PENDING_PAYMENT,
        expires_at__isnull=False,
        expires_at__lt=timezone.now(),
    ).select_related("student__user", "room")
    count = 0
    for booking in overdue:
        with transaction.atomic():
            _set_status(booking, BookingStatus.EXPIRED, notes="Payment window ended.")
            refresh_room_status(booking.room)
        notify(
            booking.student.user,
            "Booking expired",
            f"Your booking for {booking.room.room_code} expired because no payment proof was submitted in time.",
            NotificationType.BOOKING,
        )
        count += 1
    return count


def room_gender_problem(room, gender):
    if room.gender != RoomGender.UNASSIGNED and room.gender != gender:
        return "This room is assigned to students of the opposite gender. Please select another room."
    return None


def bed_problem(bed):
    """Why this bed cannot be booked right now, or None."""
    room = bed.room
    if not room.published:
        return "This room is not available for booking."
    if room.status == RoomStatus.MAINTENANCE:
        return "This room is currently under maintenance."
    if bed_availability(bed) != "Available":
        return "This bed is no longer available. Please select another bed."
    return None


def active_booking_for(student):
    return Booking.objects.filter(student=student, status__in=ACTIVE_STATUSES).first()


@transaction.atomic
def create_booking(student, bed, by):
    expire_overdue_bookings()

    if not student.gender:
        raise BookingError("Add your gender to your profile before booking.")
    existing = active_booking_for(student)
    if existing:
        raise BookingError(
            f"You already have an active booking (#{existing.id}, {existing.get_status_display()})."
        )
    problem = bed_problem(bed) or room_gender_problem(bed.room, student.gender)
    if problem:
        raise BookingError(problem)

    try:
        with transaction.atomic():
            booking = Booking.objects.create(
                student=student,
                room=bed.room,
                bed=bed,
                price=bed.room.price,
                expires_at=hold_deadline(),
            )
    except IntegrityError:
        raise BookingError("This bed was just booked by someone else. Please select another bed.")

    BookingStatusHistory.objects.create(
        booking=booking, new_status=booking.status, changed_by=by, notes="Booking created."
    )
    refresh_room_status(bed.room)
    log_action(by, "Created booking", booking, f"{bed}")
    notify(
        student.user,
        "Booking received",
        f"Bed {bed.bed_label} in {bed.room.room_code} is held for you until "
        f"{timezone.localtime(booking.expires_at):%d %b %Y %H:%M}. Upload your payment proof before then.",
        NotificationType.BOOKING,
    )
    return booking


@transaction.atomic
def submit_payment_proof(booking, by, file_url, amount, payment_method, reference_code=None):
    expire_overdue_bookings()
    booking.refresh_from_db()
    if booking.status != BookingStatus.PENDING_PAYMENT:
        raise BookingError(
            f"Payment proof can only be added to a booking that is pending payment (this one is {booking.get_status_display()})."
        )

    proof = PaymentProof.objects.create(booking=booking, uploaded_by=by, file_url=file_url)
    Payment.objects.create(
        booking=booking,
        resident=None,
        amount=amount,
        payment_method=payment_method,
        reference_code=reference_code or None,
        paid_at=timezone.now(),
        receipt_url=file_url,
    )
    booking.expires_at = None  # held while staff review the proof
    _set_status(booking, BookingStatus.PAYMENT_PROOF_SUBMITTED, by, "Payment proof uploaded.")
    log_action(by, "Submitted payment proof", booking)
    return proof


def _resident_for(student, start_date=None):
    resident = Resident.objects.filter(
        student=student, status__in=[ResidentStatus.PENDING, ResidentStatus.ACTIVE]
    ).first()
    if resident is None:
        resident = Resident.objects.create(student=student)
    resident.status = ResidentStatus.ACTIVE
    resident.check_in_date = resident.check_in_date or start_date or timezone.localdate()
    resident.check_out_date = None
    resident.save()
    return resident


def _allocate(booking, by, start_date=None, notes=None):
    resident = _resident_for(booking.student, start_date)
    Payment.objects.filter(booking=booking, resident__isnull=True).update(resident=resident)
    try:
        with transaction.atomic():
            allocation = Allocation.objects.create(
                booking=booking,
                resident=resident,
                room=booking.room,
                bed=booking.bed,
                allocated_by=by,
                notes=notes,
            )
    except IntegrityError:
        raise BookingError("This bed already has an active resident.")
    booking.bed.status = RoomBedStatus.OCCUPIED
    booking.bed.save(update_fields=["status"])
    refresh_room_status(booking.room)
    return allocation


@transaction.atomic
def confirm_booking(booking, by, notes=None):
    """Approve payment, confirm the booking and allocate the bed."""
    booking = Booking.objects.select_for_update().get(pk=booking.pk)
    if booking.status not in (BookingStatus.PAYMENT_PROOF_SUBMITTED, BookingStatus.PENDING_PAYMENT):
        raise BookingError(f"A {booking.get_status_display().lower()} booking cannot be confirmed.")

    now = timezone.now()
    booking.payment_proofs.filter(status=PaymentProofStatus.PENDING).update(
        status=PaymentProofStatus.APPROVED, reviewed_by=by, reviewed_at=now, review_notes=notes
    )
    booking.payments.filter(status=PaymentStatus.PENDING).update(status=PaymentStatus.VERIFIED, verified_by=by)

    booking.expires_at = None
    _set_status(booking, BookingStatus.CONFIRMED, by, notes or "Payment verified.")
    allocation = _allocate(booking, by, notes=notes)
    log_action(by, "Confirmed booking", booking)
    notify(
        booking.student.user,
        "Booking confirmed",
        f"Your payment was verified. You are allocated {booking.bed.bed_label} in {booking.room.room_code}.",
        NotificationType.BOOKING,
    )
    return allocation


@transaction.atomic
def reject_payment_proof(booking, by, notes=None):
    """The proof was not acceptable: the student can upload a new one."""
    booking = Booking.objects.select_for_update().get(pk=booking.pk)
    if booking.status != BookingStatus.PAYMENT_PROOF_SUBMITTED:
        raise BookingError("This booking has no payment proof waiting for review.")
    now = timezone.now()
    booking.payment_proofs.filter(status=PaymentProofStatus.PENDING).update(
        status=PaymentProofStatus.REJECTED, reviewed_by=by, reviewed_at=now, review_notes=notes
    )
    booking.payments.filter(status=PaymentStatus.PENDING).update(status=PaymentStatus.REJECTED, verified_by=by)
    booking.expires_at = hold_deadline()
    _set_status(booking, BookingStatus.PENDING_PAYMENT, by, notes or "Payment proof rejected.")
    log_action(by, "Rejected payment proof", booking, notes)
    notify(
        booking.student.user,
        "Payment proof rejected",
        (notes or "Your payment proof could not be verified.") + " Please upload a new proof.",
        NotificationType.BOOKING,
    )
    return booking


@transaction.atomic
def reject_booking(booking, by, notes=None):
    booking = Booking.objects.select_for_update().get(pk=booking.pk)
    if booking.status not in (BookingStatus.PENDING_PAYMENT, BookingStatus.PAYMENT_PROOF_SUBMITTED):
        raise BookingError(f"A {booking.get_status_display().lower()} booking cannot be rejected.")
    now = timezone.now()
    booking.payment_proofs.filter(status=PaymentProofStatus.PENDING).update(
        status=PaymentProofStatus.REJECTED, reviewed_by=by, reviewed_at=now, review_notes=notes
    )
    booking.payments.filter(status=PaymentStatus.PENDING).update(status=PaymentStatus.REJECTED, verified_by=by)
    booking.expires_at = None
    _set_status(booking, BookingStatus.REJECTED, by, notes)
    refresh_room_status(booking.room)
    log_action(by, "Rejected booking", booking, notes)
    notify(
        booking.student.user,
        "Booking rejected",
        notes or f"Your booking for {booking.room.room_code} was rejected.",
        NotificationType.BOOKING,
    )
    return booking


@transaction.atomic
def cancel_booking(booking, by):
    booking = Booking.objects.select_for_update().get(pk=booking.pk)
    if booking.status != BookingStatus.PENDING_PAYMENT:
        raise BookingError("Only bookings that are still pending payment can be cancelled.")
    booking.expires_at = None
    _set_status(booking, BookingStatus.CANCELLED, by, "Cancelled by student.")
    refresh_room_status(booking.room)
    log_action(by, "Cancelled booking", booking)
    return booking


@transaction.atomic
def allocate_directly(student, bed, by, start_date=None, notes=None):
    """
    Admin/porter allocation without the online booking flow
    (e.g. a walk-in who paid at the office). Creates a confirmed booking.
    """
    expire_overdue_bookings()
    if active_booking_for(student):
        raise BookingError("This student already has an active booking or allocation.")
    if bed.room.status == RoomStatus.MAINTENANCE:
        raise BookingError("This room is under maintenance.")
    if bed_availability(bed) != "Available":
        raise BookingError("This bed is not available.")
    problem = room_gender_problem(bed.room, student.gender)
    if problem:
        raise BookingError(problem)

    try:
        with transaction.atomic():
            booking = Booking.objects.create(
                student=student, room=bed.room, bed=bed, price=bed.room.price,
                status=BookingStatus.CONFIRMED,
            )
    except IntegrityError:
        raise BookingError("This bed was just taken. Please select another bed.")
    BookingStatusHistory.objects.create(
        booking=booking, new_status=booking.status, changed_by=by, notes="Allocated directly by staff."
    )
    allocation = _allocate(booking, by, start_date=start_date, notes=notes)
    log_action(by, "Allocated bed", allocation, f"{student.student_id} -> {bed}")
    notify(
        student.user,
        "Bed allocated",
        f"You have been allocated {bed.bed_label} in {bed.room.room_code}.",
        NotificationType.BOOKING,
    )
    return allocation


@transaction.atomic
def reallocate(allocation, new_bed, by, effective_date=None, notes=None):
    allocation = Allocation.objects.select_for_update().get(pk=allocation.pk)
    if allocation.status != AllocationStatus.ACTIVE:
        raise BookingError("Only active allocations can be moved.")
    if new_bed.pk == allocation.bed_id:
        raise BookingError("The resident is already in this bed.")
    if new_bed.room.status == RoomStatus.MAINTENANCE or bed_availability(new_bed) != "Available":
        raise BookingError("The new bed is not available.")
    student = allocation.resident.student
    problem = room_gender_problem(new_bed.room, student.gender)
    if problem:
        raise BookingError(problem)

    old_bed, old_room = allocation.bed, allocation.room
    allocation.status = AllocationStatus.RELEASED
    allocation.notes = "\n".join(filter(None, [allocation.notes, f"Moved to {new_bed} on {effective_date or timezone.localdate()}."]))
    allocation.save(update_fields=["status", "notes"])
    old_bed.status = RoomBedStatus.AVAILABLE
    old_bed.save(update_fields=["status"])

    booking = allocation.booking
    booking.room, booking.bed = new_bed.room, new_bed
    _set_status(booking, booking.status, by, f"Reallocated from {old_bed} to {new_bed}. {notes or ''}".strip())

    new_allocation = Allocation.objects.create(
        booking=booking, resident=allocation.resident, room=new_bed.room, bed=new_bed,
        allocated_by=by, notes=notes,
    )
    new_bed.status = RoomBedStatus.OCCUPIED
    new_bed.save(update_fields=["status"])
    refresh_room_status(old_room)
    refresh_room_status(new_bed.room)
    log_action(by, "Reallocated bed", new_allocation, f"{old_bed} -> {new_bed}")
    notify(
        student.user,
        "Room change",
        f"You have been moved to {new_bed.bed_label} in {new_bed.room.room_code}.",
        NotificationType.BOOKING,
    )
    return new_allocation


@transaction.atomic
def release_allocation(allocation, by, check_out_date=None, notes=None, cancelled=False):
    """Check a resident out (or cancel an allocation) and free the bed."""
    allocation = Allocation.objects.select_for_update().get(pk=allocation.pk)
    if allocation.status != AllocationStatus.ACTIVE:
        raise BookingError("This allocation is not active.")
    allocation.status = AllocationStatus.CANCELLED if cancelled else AllocationStatus.RELEASED
    if notes:
        allocation.notes = "\n".join(filter(None, [allocation.notes, notes]))
    allocation.save(update_fields=["status", "notes"])

    bed = allocation.bed
    bed.status = RoomBedStatus.AVAILABLE
    bed.save(update_fields=["status"])

    booking = allocation.booking
    if booking.status == BookingStatus.CONFIRMED:
        _set_status(booking, BookingStatus.CANCELLED if cancelled else BookingStatus.COMPLETED, by, notes)

    resident = allocation.resident
    if not resident.allocations.filter(status=AllocationStatus.ACTIVE).exists():
        resident.status = ResidentStatus.CHECKED_OUT
        resident.check_out_date = check_out_date or timezone.localdate()
        resident.save(update_fields=["status", "check_out_date"])

    refresh_room_status(allocation.room)
    log_action(by, "Cancelled allocation" if cancelled else "Checked out resident", allocation)
    return allocation


def payment_summary(booking):
    """Total due, amount verified as paid, and a status label for the student dashboard."""
    if booking is None:
        return None
    paid = booking.payments.filter(status=PaymentStatus.VERIFIED).aggregate(s=Sum("amount"))["s"] or Decimal("0")
    pending = booking.payments.filter(status=PaymentStatus.PENDING).exists()
    total = booking.price
    if paid >= total:
        label = "Paid"
    elif pending:
        label = "Pending Verification"
    else:
        label = "Pending Balance"
    return {
        "total_amount": money(total),
        "amount_paid": money(paid),
        "balance": money(max(total - paid, Decimal("0"))),
        "status": label,
    }
