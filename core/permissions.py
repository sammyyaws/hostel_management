from rest_framework.permissions import SAFE_METHODS, BasePermission

from accounts.models import UserRole


def is_admin(user):
    return bool(
        user
        and user.is_authenticated
        and (user.is_superuser or user.role == UserRole.ADMIN)
    )


def is_porter(user):
    return bool(user and user.is_authenticated and user.role == UserRole.PORTER)


def is_management(user):
    """Admins and porters run the hostel day to day."""
    return is_admin(user) or is_porter(user)


def is_student(user):
    return bool(user and user.is_authenticated and user.role == UserRole.STUDENT)


class IsAdmin(BasePermission):
    message = "Only administrators can do this."

    def has_permission(self, request, view):
        return is_admin(request.user)


class IsManagement(BasePermission):
    message = "Only administrators and porters can do this."

    def has_permission(self, request, view):
        return is_management(request.user)


class IsStudent(BasePermission):
    message = "Only students can do this."

    def has_permission(self, request, view):
        return is_student(request.user)


class IsManagementOrReadOnly(BasePermission):
    """Anyone can read; only admins and porters can write."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return is_management(request.user)
