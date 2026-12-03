from rest_framework import serializers
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()

class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True) # Password dikhna nahi chahiye response me
    role = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = ('id', 'email', 'username', 'password', 'role', 'first_name', 'last_name')

    def create(self, validated_data):
        # User create karte waqt password hash karna zaroori hai
        user = User.objects.create_user(
            email=validated_data['email'],
            username=validated_data['username'],
            password=validated_data['password'],
            role=User.Roles.CITIZEN,
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', '')
        )
        return user
    
class CustomTokenSerializer(TokenObtainPairSerializer):
    username_field = 'email' # Login email se hoga, username se nahi
    def validate(self, attrs):
        data = super().validate(attrs)
        # Token response me user ka role bhi bhejna
        data['role'] = self.user.role
        return data


class FieldWorkerSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    officer_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = ('id', 'name', 'email', 'officer_id', 'is_active')

    def get_name(self, obj):
        full_name = obj.get_full_name().strip()
        return full_name or obj.username or obj.email


class StaffSerializer(serializers.ModelSerializer):
    officer = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role=User.Roles.OFFICER, is_active=True),
        allow_null=True,
        required=False,
    )
    officer_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'is_active',
            'officer',
            'officer_name',
            'date_joined',
        )
        read_only_fields = ('role', 'date_joined')

    def validate(self, attrs):
        if self.instance.role != User.Roles.FIELD_WORKER and 'officer' in attrs:
            raise serializers.ValidationError(
                {'officer': 'Only field workers can be linked to an officer.'}
            )
        return attrs

    def get_officer_name(self, obj):
        if not obj.officer:
            return None

        full_name = obj.officer.get_full_name().strip()
        return full_name or obj.officer.username or obj.officer.email


class StaffCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    role = serializers.ChoiceField(
        choices=(
            (User.Roles.OFFICER, 'Officer'),
            (User.Roles.FIELD_WORKER, 'Field Worker'),
        )
    )
    officer = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role=User.Roles.OFFICER, is_active=True),
        allow_null=True,
        required=False,
    )

    class Meta:
        model = User
        fields = (
            'id',
            'username',
            'email',
            'password',
            'first_name',
            'last_name',
            'role',
            'officer',
        )

    def validate(self, attrs):
        if attrs['role'] == User.Roles.OFFICER and attrs.get('officer'):
            raise serializers.ValidationError(
                {'officer': 'Officer accounts cannot report to another officer.'}
            )
        return attrs

    def create(self, validated_data):
        password = validated_data.pop('password')
        validated_data.setdefault('officer', None)
        return User.objects.create_user(password=password, **validated_data)
