from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.urls import reverse
from .models import Issue

User = get_user_model()


class ProtectedResolutionImageField(serializers.ImageField):
    def to_representation(self, value):
        if not value:
            return None

        prefix = 'resolved_issues/'
        if not value.name.startswith(prefix):
            return None

        url = reverse(
            'resolution-evidence',
            kwargs={'image_path': value.name[len(prefix):]},
        )
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url


class IssueSerializer(serializers.ModelSerializer):
    reporter_name = serializers.ReadOnlyField(source='reporter.username')
    assigned_to_name = serializers.SerializerMethodField()
    assigned_to_email = serializers.ReadOnlyField(source='assigned_to.email')
    assigned_officer_name = serializers.SerializerMethodField()
    assigned_to = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role=User.Roles.FIELD_WORKER, is_active=True),
        allow_null=True,
        required=False,
    )
    assigned_officer = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role=User.Roles.OFFICER, is_active=True),
        allow_null=True,
        required=False,
    )
    resolved_image = ProtectedResolutionImageField(required=False, allow_null=True)

    class Meta:
        model = Issue
        fields = '__all__'
        read_only_fields = ['reporter', 'ai_classification', 'ai_confidence_score']
        # Note: Status aur Priority user set nahi karega, wo admin/AI karega

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get('request')
        user = getattr(request, 'user', None)

        if not user or not user.is_authenticated or user.role not in (
            User.Roles.ADMIN,
            User.Roles.OFFICER,
        ):
            for field_name in (
                'ai_classification',
                'ai_confidence_score',
                'ai_approved',
            ):
                fields.pop(field_name, None)

        return fields

    def get_assigned_to_name(self, obj):
        if not obj.assigned_to:
            return None

        full_name = obj.assigned_to.get_full_name().strip()
        return full_name or obj.assigned_to.username or obj.assigned_to.email

    def get_assigned_officer_name(self, obj):
        if not obj.assigned_officer:
            return None

        full_name = obj.assigned_officer.get_full_name().strip()
        return full_name or obj.assigned_officer.username or obj.assigned_officer.email
