from rest_framework import serializers
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()

class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True) # Password dikhna nahi chahiye response me

    class Meta:
        model = User
        fields = ('id', 'email', 'username', 'password', 'role', 'first_name', 'last_name')

    def create(self, validated_data):
        # User create karte waqt password hash karna zaroori hai
        user = User.objects.create_user(
            email=validated_data['email'],
            username=validated_data['username'],
            password=validated_data['password'],
            role=validated_data.get('role', 'CITIZEN'), # Default role Citizen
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