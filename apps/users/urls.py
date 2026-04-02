from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)
from .views import RegisterView
from .views import CustomTokenView
urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    # path('login/', TokenObtainPairView.as_view(), name='token_obtain_pair'), 
    path('login/', CustomTokenView.as_view(), name='token_obtain_pair'), # Custom Token View use karna hai    
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]