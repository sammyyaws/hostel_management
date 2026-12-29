
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils.http import urlsafe_base64_decode

from rest_framework import serializers
from rest_framework_simplejwt.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

import secrets

from .models import (
    Staff,
    StaffPosition,
    StaffStatus,
    Student,
    UserRole,
    UserStatus,
    StudentGender,
)

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        required=True,
        trim_whitespace=False,
        validators=[validate_password],
    )

    full_name = serializers.CharField(
        write_only=True,
        max_length=150,
    )

    student_id = serializers.CharField(
        write_only=True,
        max_length=50,
    )

    phone = serializers.CharField(
        write_only=True,
        max_length=30,
        required=False,
        allow_blank=True,
    )

    # ADDED: Gender belongs to the Student model, not User.
    gender = serializers.ChoiceField(
        choices=StudentGender.choices,
        write_only=True,
        required=True,
    )

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "password",
            "full_name",
            "student_id",
            "gender",
            "phone",
            "role",
            "status",
            "created_at",
            "updated_at",
            "last_login",
            "is_staff",
            "is_superuser",
            "is_active",
        ]

        read_only_fields = [
            "id",
            "role",
            "status",
            "created_at",
            "updated_at",
            "last_login",
            "is_staff",
            "is_superuser",
            "is_active",
        ]

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        return value

    def validate_student_id(self, value):
        value = value.strip()
        if Student.objects.filter(student_id__iexact=value).exists():
            raise serializers.ValidationError(
                "This student ID is already registered."
            )
        return value

    @transaction.atomic
    def create(self, validated_data):
        password = validated_data.pop("password")
        full_name = validated_data.pop("full_name")
        student_id = validated_data.pop("student_id")
        phone = validated_data.pop("phone", "")

        # ADDED: Extract the submitted gender.
        gender = validated_data.pop("gender")

        user = User.objects.create_user(
            password=password,
            role=UserRole.STUDENT,
            status=UserStatus.ACTIVE,
            **validated_data,
        )

        Student.objects.create(
            user=user,
            full_name=full_name,
            student_id=student_id,
            phone=phone,
            gender=gender,  # ADDED: Save gender to the Student record.
        )

        return user


class LoginSerializer(TokenObtainPairSerializer):
    # Same words whether the account or the password is wrong.
    default_error_messages = {"no_active_account": "Invalid email/student ID or password."}

    login = serializers.CharField(
        write_only=True,
        trim_whitespace=True,
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields.pop("email", None)

    def validate(self, attrs):
        login = attrs.pop("login").strip()

        # Students may sign in with their email or their student ID.
        user = User.objects.filter(email__iexact=login).first()
        if user is None:
            student = Student.objects.select_related("user").filter(
                student_id__iexact=login
            ).first()
            user = student.user if student else None

        if user is None:
            raise AuthenticationFailed(
                "Invalid email/student ID or password."
            )

        if not user.is_active or user.status != UserStatus.ACTIVE:
            raise AuthenticationFailed(
                "Your account is inactive or suspended."
            )

        attrs["email"] = user.email
        data = super().validate(attrs)

        data["user"] = {
            "id": self.user.id,
            "email": self.user.email,
            "role": self.user.role,
            "status": self.user.status,
            "full_name": full_name_of(self.user),
        }

        return data


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    password = serializers.CharField(trim_whitespace=False)

    def validate(self, attrs):
        try:
            user = User.objects.get(pk=urlsafe_base64_decode(attrs["uid"]).decode(), is_active=True)
        except (User.DoesNotExist, ValueError, OverflowError, DjangoValidationError):
            user = None
        if user is None or not default_token_generator.check_token(user, attrs["token"]):
            raise serializers.ValidationError(
                {"detail": "This link has expired or was already used. Request a new one."}
            )
        try:
            validate_password(attrs["password"], user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": exc.messages})
        attrs["user"] = user
        return attrs

    def save(self):
        user = self.validated_data["user"]
        user.set_password(self.validated_data["password"])
        user.save(update_fields=["password"])
        return user


def full_name_of(user):
    for related in ("student", "staff"):
        profile = getattr(user, related, None) if hasattr(user, related) else None
        if profile is not None:
            return profile.full_name
    return ""


class CurrentUserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    student_id = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "email", "role", "status", "full_name", "student_id", "last_login", "created_at"]

    def get_full_name(self, obj):
        return full_name_of(obj)

    def get_student_id(self, obj):
        student = getattr(obj, "student", None) if hasattr(obj, "student") else None
        return student.student_id if student else None


# Profile update serializer

class StudentProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(
        source="user.email",
        read_only=True,
    )

    is_profile_complete = serializers.SerializerMethodField()

    class Meta:
        model = Student
        fields = [
            "full_name",
            "student_id",
            "email",
            "phone",
            "gender",
            "program",
            "year_of_study",
            "emergency_contact",
            "is_profile_complete",
        ]
        # Student ID and gender are fixed at registration (gender drives room eligibility).
        read_only_fields = ["student_id", "gender", "email", "is_profile_complete"]

    def validate_year_of_study(self, value):
        if value is not None and not 1 <= value <= 8:
            raise serializers.ValidationError("Year of study must be between 1 and 8.")
        return value

    def get_is_profile_complete(self, obj):
        required_fields = [
            obj.full_name,
            obj.student_id,
            obj.phone,
            obj.gender,
            obj.program,
            obj.year_of_study,
        ]

        return all(
            value is not None and str(value).strip() != ""
            for value in required_fields
        )


# Staff management (admin only)

POSITION_ROLES = {
    StaffPosition.MANAGER: UserRole.ADMIN,
    StaffPosition.PORTER: UserRole.PORTER,
    StaffPosition.CLEANER: UserRole.STAFF,
    StaffPosition.OTHER: UserRole.STAFF,
}


class StaffSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email")
    role = serializers.CharField(source="user.role", read_only=True)
    position_display = serializers.CharField(source="get_position_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    last_login = serializers.DateTimeField(source="user.last_login", read_only=True)
    password = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
        trim_whitespace=False,
        help_text="Leave empty to generate a temporary password.",
    )

    class Meta:
        model = Staff
        fields = [
            "id",
            "full_name",
            "email",
            "phone",
            "department",
            "position",
            "position_display",
            "role",
            "status",
            "status_display",
            "password",
            "last_login",
            "created_at",
        ]
        read_only_fields = ["id", "role", "created_at"]

    def validate_email(self, value):
        value = value.strip().lower()
        qs = User.objects.filter(email__iexact=value)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.user_id)
        if qs.exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_password(self, value):
        if value:
            validate_password(value)
        return value

    @transaction.atomic
    def create(self, validated_data):
        user_data = validated_data.pop("user")
        password = validated_data.pop("password", "") or None
        generated = None
        if not password:
            generated = password = secrets.token_urlsafe(9)

        position = validated_data.get("position", StaffPosition.OTHER)
        user = User.objects.create_user(
            email=user_data["email"],
            password=password,
            role=POSITION_ROLES[position],
            status=UserStatus.ACTIVE,
        )
        staff = Staff.objects.create(user=user, **validated_data)
        # Shown once in the create response so the admin can pass it on.
        staff.temporary_password = generated
        return staff

    @transaction.atomic
    def update(self, instance, validated_data):
        user = instance.user
        user_data = validated_data.pop("user", {})
        password = validated_data.pop("password", "")

        if "email" in user_data:
            user.email = user_data["email"]
        if password:
            user.set_password(password)
        if "position" in validated_data:
            user.role = POSITION_ROLES[validated_data["position"]]
        if "status" in validated_data:
            active = validated_data["status"] == StaffStatus.ACTIVE
            user.is_active = active
            user.status = UserStatus.ACTIVE if active else UserStatus(validated_data["status"])
        user.save()

        return super().update(instance, validated_data)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        temporary = getattr(instance, "temporary_password", None)
        if temporary:
            data["temporary_password"] = temporary
        return data


class StudentLookupSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", read_only=True)
    has_active_booking = serializers.SerializerMethodField()

    class Meta:
        model = Student
        fields = ["id", "full_name", "student_id", "email", "phone", "gender", "program", "year_of_study", "status", "has_active_booking"]

    def get_has_active_booking(self, obj):
        return obj.bookings.filter(status__in=["PENDING_PAYMENT", "PAYMENT_PROOF_SUBMITTED", "CONFIRMED"]).exists()
