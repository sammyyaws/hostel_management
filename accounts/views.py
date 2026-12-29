from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.db.models import Q
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import generics, permissions, status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenRefreshView

from core.permissions import IsAdmin, IsManagement
from core.utils import log_action, send_email

from .models import Staff, StaffStatus, Student, User, UserRole, UserStatus
from .serializers import (
    CurrentUserSerializer,
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    StaffSerializer,
    StudentLookupSerializer,
    StudentProfileSerializer,
    UserSerializer,
)


class PublicAuthMixin:
    """
    Ignore any (possibly stale) Authorization header on public auth endpoints,
    but still answer bad credentials with 401 rather than 403.
    """

    authentication_classes = []

    def get_authenticate_header(self, request):
        return 'Bearer realm="api"'


class RegisterView(PublicAuthMixin, generics.CreateAPIView):
    """
    Register a new student account (User + Student profile).
    """

    serializer_class = UserSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = "register"


class LoginView(PublicAuthMixin, APIView):
    """
    Login using email or student ID.
    Returns access and refresh JWT tokens and the user.
    """

    permission_classes = [permissions.AllowAny]
    throttle_scope = "login"

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data)


class PasswordResetRequestView(PublicAuthMixin, APIView):
    """
    Email a reset link. The answer is the same whether or not the account
    exists, so this cannot be used to find out who has an account.
    """

    permission_classes = [permissions.AllowAny]
    throttle_scope = "password_reset"

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(
            email__iexact=serializer.validated_data["email"], is_active=True
        ).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            send_email(
                user.email,
                "Reset your password",
                "Open this link to choose a new password:\n\n"
                f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}\n\n"
                "If you did not ask for this, you can ignore this email.",
            )
        return Response(
            {"detail": "If that email has an account, we have sent a link to reset the password."}
        )


class PasswordResetConfirmView(PublicAuthMixin, APIView):
    """Set a new password with the uid and token from the emailed link."""

    permission_classes = [permissions.AllowAny]
    throttle_scope = "login"

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        log_action(user, "Reset password", user)
        return Response({"detail": "Your password has been changed."})


class CurrentUserView(APIView):
    """
    Return the currently authenticated user.
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(CurrentUserSerializer(request.user).data)


class RefreshTokenView(PublicAuthMixin, TokenRefreshView):
    """
    Generate a new access token using a valid refresh token.
    """

    permission_classes = [permissions.AllowAny]


class StudentProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get_student(self, request):
        if request.user.role != UserRole.STUDENT:
            return None

        try:
            return request.user.student
        except Student.DoesNotExist:
            return None

    def get(self, request):
        student = self.get_student(request)

        if student is None:
            return Response(
                {"detail": "Student profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(StudentProfileSerializer(student).data)

    def patch(self, request):
        student = self.get_student(request)

        if student is None:
            return Response(
                {"detail": "Student profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = StudentProfileSerializer(student, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)


class StaffViewSet(viewsets.ModelViewSet):
    """
    Admin management of staff accounts (managers, porters, cleaners).
    DELETE deactivates the account instead of removing it, so history is kept.

    Filters: ?status=ACTIVE&position=PORTER&search=kwame
    """

    serializer_class = StaffSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        qs = Staff.objects.select_related("user")
        params = self.request.query_params
        if params.get("status"):
            qs = qs.filter(status=params["status"].upper())
        if params.get("position"):
            qs = qs.filter(position=params["position"].upper())
        if params.get("search"):
            term = params["search"]
            qs = qs.filter(
                Q(full_name__icontains=term) | Q(user__email__icontains=term) | Q(phone__icontains=term)
            )
        return qs

    def perform_create(self, serializer):
        staff = serializer.save()
        log_action(self.request.user, "Created staff account", staff, staff.user.email)

    def perform_update(self, serializer):
        staff = serializer.save()
        log_action(self.request.user, "Updated staff account", staff)

    def destroy(self, request, *args, **kwargs):
        staff = self.get_object()
        if staff.user_id == request.user.id:
            return Response({"detail": "You cannot deactivate your own account."}, status=status.HTTP_400_BAD_REQUEST)
        staff.status = StaffStatus.INACTIVE
        staff.save(update_fields=["status"])
        staff.user.is_active = False
        staff.user.status = UserStatus.INACTIVE
        staff.user.save(update_fields=["is_active", "status"])
        log_action(request.user, "Deactivated staff account", staff)
        return Response(StaffSerializer(staff).data)


class StudentLookupViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Students, for admins and porters picking someone to allocate
    (e.g. walk-ins who have not booked online).

    Filters: ?search=kofi&without_allocation=true
    """

    permission_classes = [IsManagement]

    serializer_class = StudentLookupSerializer

    def get_queryset(self):
        qs = Student.objects.select_related("user")
        params = self.request.query_params
        if params.get("search"):
            term = params["search"]
            qs = qs.filter(
                Q(full_name__icontains=term) | Q(student_id__icontains=term) | Q(user__email__icontains=term)
            )
        if params.get("without_allocation") == "true":
            qs = qs.exclude(resident_records__allocations__status="ACTIVE")
        return qs.distinct()
