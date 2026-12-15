from notifications.models import Notification, NotificationType
from reports.models import AuditLog


def log_action(actor, action, entity=None, details=None):
    """Record who did what in the audit log."""
    AuditLog.objects.create(
        actor=actor if actor and actor.is_authenticated else None,
        action=action,
        entity_type=entity.__class__.__name__ if entity is not None else None,
        entity_id=getattr(entity, "pk", None),
        details=details,
    )


def notify(user, title, message, type=NotificationType.INFO):
    if user is None:
        return None
    return Notification.objects.create(user=user, title=title, message=message, type=type)


def display(choices, value):
    """Human label for a TextChoices value, e.g. 'PENDING_PAYMENT' -> 'Pending Payment'."""
    try:
        return choices(value).label
    except ValueError:
        return value


def money(value):
    """Decimal -> '2500.00' (aggregates on SQLite can drop the decimals)."""
    from decimal import Decimal

    return str(Decimal(value or 0).quantize(Decimal("0.01")))
