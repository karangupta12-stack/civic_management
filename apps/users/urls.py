from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)
from .views import RegisterView
from .views import CustomTokenView
from .views import FieldWorkerListView
from .views import OfficerListView, StaffDetailView, StaffListCreateView
urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    # path('login/', TokenObtainPairView.as_view(), name='token_obtain_pair'), 
    path('login/', CustomTokenView.as_view(), name='token_obtain_pair'), # Custom Token View use karna hai    
    path('workers/', FieldWorkerListView.as_view(), name='field-worker-list'),
    path('officers/', OfficerListView.as_view(), name='officer-list'),
    path('staff/', StaffListCreateView.as_view(), name='staff-list'),
    path('staff/<int:pk>/', StaffDetailView.as_view(), name='staff-detail'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]
