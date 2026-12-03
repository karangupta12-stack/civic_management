from django.shortcuts import render
from rest_framework import generics, status
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework.exceptions import PermissionDenied
from django.contrib.auth import get_user_model
from .serializers import (
    FieldWorkerSerializer,
    StaffCreateSerializer,
    StaffSerializer,
    UserRegistrationSerializer,
)
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import CustomTokenSerializer

User = get_user_model()


class IsSuperAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Roles.ADMIN
        )


class RegisterView(generics.CreateAPIView):
    serializer_class = UserRegistrationSerializer
    permission_classes = [AllowAny] # Bina login kiye bhi register kar sakein

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({
            "user": serializer.data,
            "message": "User registered successfully!",
        }, status=status.HTTP_201_CREATED)
        
class CustomTokenView(TokenObtainPairView):
    serializer_class = CustomTokenSerializer


class FieldWorkerListView(generics.ListAPIView):
    serializer_class = FieldWorkerSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role == User.Roles.ADMIN:
            return User.objects.filter(
                role=User.Roles.FIELD_WORKER,
            ).select_related('officer').order_by('first_name', 'last_name', 'username')

        if self.request.user.role == User.Roles.OFFICER:
            return User.objects.filter(
                role=User.Roles.FIELD_WORKER,
                officer=self.request.user,
            ).order_by('first_name', 'last_name', 'username')

        raise PermissionDenied("Only Super Admins and officers can view field workers.")


class OfficerListView(generics.ListAPIView):
    serializer_class = FieldWorkerSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]

    def get_queryset(self):
        return User.objects.filter(
            role=User.Roles.OFFICER,
            is_active=True,
        ).order_by('first_name', 'last_name', 'username')


class StaffListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]
    queryset = User.objects.filter(
        role__in=(User.Roles.OFFICER, User.Roles.FIELD_WORKER)
    ).select_related('officer').order_by('role', 'first_name', 'last_name', 'username')

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return StaffCreateSerializer
        return StaffSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        staff_member = serializer.save()
        return Response(
            StaffSerializer(staff_member, context=self.get_serializer_context()).data,
            status=status.HTTP_201_CREATED,
        )


class StaffDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = StaffSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]
    queryset = User.objects.filter(
        role__in=(User.Roles.OFFICER, User.Roles.FIELD_WORKER)
    ).select_related('officer')
