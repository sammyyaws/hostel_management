from django.db.models import Q
from django.utils import timezone

from accounts.models import UserRole

from .models import Announcement, AnnouncementAudience


def announcement_status(announcement, now=None):
    """Draft | Scheduled | Published | Expired, derived from the dates."""
    now = now or timezone.now()
    if announcement.published_at is None:
        return "Draft"
    if announcement.published_at > now:
        return "Scheduled"
    if announcement.expires_at and announcement.expires_at <= now:
        return "Expired"
    return "Published"


def _student_block(user):
    from bookings.models import Allocation, AllocationStatus

    allocation = (
        Allocation.objects.filter(resident__student__user=user, status=AllocationStatus.ACTIVE)
        .select_related("room")
        .first()
    )
    return allocation.room.block if allocation else None


def announcements_for(user):
    """Published, unexpired announcements this user is in the audience for."""
    now = timezone.now()
    qs = Announcement.objects.filter(published_at__isnull=False, published_at__lte=now).filter(
        Q(expires_at__isnull=True) | Q(expires_at__gt=now)
    )
    audiences = Q(audience=AnnouncementAudience.ALL)
    role = user.role
    if user.is_superuser or role == UserRole.ADMIN:
        return qs.order_by("-published_at")
    if role == UserRole.STUDENT:
        block = _student_block(user)
        residents = Q(audience=AnnouncementAudience.RESIDENTS) & (Q(block__isnull=True) | Q(block=""))
        if block:
            residents |= Q(audience=AnnouncementAudience.RESIDENTS, block__iexact=block)
        audiences |= residents
    if role in (UserRole.STAFF, UserRole.PORTER):
        audiences |= Q(audience=AnnouncementAudience.STAFF)
    if role == UserRole.PORTER:
        audiences |= Q(audience=AnnouncementAudience.PORTERS)
    return qs.filter(audiences).order_by("-published_at")
