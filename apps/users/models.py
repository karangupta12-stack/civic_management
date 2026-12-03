from django.db import models

# Create your models here.
from django.contrib.auth.models import AbstractUser, UserManager
from django.utils.translation import gettext_lazy as _

class CustomUserManager(UserManager):
    def create_superuser(self, username, email=None, password=None, **extra_fields):
        extra_fields.setdefault('role', 'ADMIN')
        return super().create_superuser(username, email=email, password=password, **extra_fields)

class User(AbstractUser):
    class Roles(models.TextChoices):
        ADMIN = 'ADMIN', 'Super Admin'
        OFFICER = 'OFFICER', 'Department Officer'
        FIELD_WORKER = 'FIELD_WORKER', 'Field Worker'
        CITIZEN = 'CITIZEN', 'Citizen'

    email = models.EmailField(_('email address'), unique=True)
    role = models.CharField(max_length=20, choices=Roles.choices, default=Roles.CITIZEN)
    officer = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='field_workers',
        limit_choices_to={'role': Roles.OFFICER},
    )
    
    # Multi-tenancy ke liye (Optional start me, par baad me kaam aayega)
    # tenant = models.ForeignKey('tenants.Tenant', on_delete=models.SET_NULL, null=True)

    objects = CustomUserManager()
    
    USERNAME_FIELD = 'email'  # Login with Email
    REQUIRED_FIELDS = ['username', 'first_name', 'last_name']

    def __str__(self):
        return f"{self.email} ({self.role})"
