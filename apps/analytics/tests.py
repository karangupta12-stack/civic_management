from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.issues.models import Issue


User = get_user_model()


class DashboardStatsScopeTests(APITestCase):
    def test_officer_stats_only_include_their_assigned_issues(self):
        officer = User.objects.create_user(
            username="officer",
            email="officer@example.com",
            password="StrongPass123!",
            role=User.Roles.OFFICER,
        )
        other_officer = User.objects.create_user(
            username="other-officer",
            email="other-officer@example.com",
            password="StrongPass123!",
            role=User.Roles.OFFICER,
        )
        reporter = User.objects.create_user(
            username="citizen",
            email="citizen@example.com",
            password="StrongPass123!",
        )
        for assigned_officer in (officer, other_officer):
            Issue.objects.create(
                reporter=reporter,
                title="Reported issue",
                description="Issue details",
                latitude="40.712800",
                longitude="-74.006000",
                assigned_officer=assigned_officer,
            )

        self.client.force_authenticate(officer)
        response = self.client.get(reverse("dashboard-stats"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_issues"], 1)
