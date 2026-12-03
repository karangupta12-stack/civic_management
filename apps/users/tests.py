from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


User = get_user_model()


class UserRegistrationTests(APITestCase):
    def test_registration_defaults_to_citizen(self):
        response = self.client.post(
            reverse("register"),
            {
                "username": "new-citizen",
                "email": "citizen@example.com",
                "password": "StrongPass123!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertNotIn("password", response.data["user"])
        self.assertEqual(response.data["user"]["role"], User.Roles.CITIZEN)
        self.assertEqual(
            User.objects.get(email="citizen@example.com").role,
            User.Roles.CITIZEN,
        )

    def test_registration_ignores_submitted_roles(self):
        for index, role in enumerate(
            ("ADMIN", "OFFICER", "FIELD_WORKER", "SUPER_ADMIN")
        ):
            with self.subTest(role=role):
                email = f"citizen-{index}@example.com"
                response = self.client.post(
                    reverse("register"),
                    {
                        "username": f"citizen-{index}",
                        "email": email,
                        "password": "StrongPass123!",
                        "role": role,
                    },
                    format="json",
                )

                self.assertEqual(response.status_code, 201)
                self.assertEqual(response.data["user"]["role"], User.Roles.CITIZEN)
                self.assertEqual(User.objects.get(email=email).role, User.Roles.CITIZEN)


class StaffManagementTests(APITestCase):
    def create_user(self, username, role, officer=None, is_active=True):
        return User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password="StrongPass123!",
            role=role,
            officer=officer,
            is_active=is_active,
        )

    def test_only_admin_can_create_staff_with_staff_roles(self):
        admin = self.create_user("admin", User.Roles.ADMIN)
        self.client.force_authenticate(admin)

        response = self.client.post(
            reverse("staff-list"),
            {
                "username": "officer",
                "email": "officer@example.com",
                "password": "StrongPass123!",
                "role": User.Roles.OFFICER,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertNotIn("password", response.data)
        staff_member = User.objects.get(username="officer")
        self.assertEqual(staff_member.role, User.Roles.OFFICER)
        self.assertFalse(staff_member.is_staff)
        self.assertFalse(staff_member.is_superuser)
        self.assertTrue(staff_member.check_password("StrongPass123!"))

        response = self.client.post(
            reverse("staff-list"),
            {
                "username": "second-admin",
                "email": "second-admin@example.com",
                "password": "StrongPass123!",
                "role": User.Roles.ADMIN,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(username="second-admin").exists())

        response = self.client.post(
            reverse("staff-list"),
            {
                "username": "field-worker",
                "email": "field-worker@example.com",
                "password": "StrongPass123!",
                "role": User.Roles.FIELD_WORKER,
                "officer": staff_member.pk,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        worker = User.objects.get(username="field-worker")
        self.assertEqual(worker.role, User.Roles.FIELD_WORKER)
        self.assertEqual(worker.officer_id, staff_member.pk)

    def test_staff_update_cannot_change_role_and_can_deactivate_account(self):
        admin = self.create_user("admin", User.Roles.ADMIN)
        officer = self.create_user("officer", User.Roles.OFFICER)
        self.client.force_authenticate(admin)

        response = self.client.patch(
            reverse("staff-detail", kwargs={"pk": officer.pk}),
            {"role": User.Roles.ADMIN, "is_active": False},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        officer.refresh_from_db()
        self.assertEqual(officer.role, User.Roles.OFFICER)
        self.assertFalse(officer.is_active)

    def test_deactivated_staff_cannot_use_authenticated_staff_endpoints(self):
        worker = self.create_user("worker", User.Roles.FIELD_WORKER)
        access_token = str(RefreshToken.for_user(worker).access_token)
        worker.is_active = False
        worker.save(update_fields=["is_active"])

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
        for endpoint in ("field-worker-list", "staff-list"):
            with self.subTest(endpoint=endpoint):
                response = self.client.get(reverse(endpoint))
                self.assertEqual(response.status_code, 401)

    def test_officers_only_receive_their_linked_workers(self):
        officer = self.create_user("officer", User.Roles.OFFICER)
        other_officer = self.create_user("other-officer", User.Roles.OFFICER)
        linked_worker = self.create_user(
            "linked-worker", User.Roles.FIELD_WORKER, officer=officer
        )
        self.create_user(
            "other-worker", User.Roles.FIELD_WORKER, officer=other_officer
        )
        self.create_user(
            "inactive-worker",
            User.Roles.FIELD_WORKER,
            officer=officer,
            is_active=False,
        )
        self.client.force_authenticate(officer)

        response = self.client.get(reverse("field-worker-list"))

        self.assertEqual(response.status_code, 200)
        returned_ids = {item["id"] for item in response.data}
        self.assertEqual(
            returned_ids,
            {linked_worker.pk, User.objects.get(username="inactive-worker").pk},
        )
        self.assertNotIn(
            User.objects.get(username="other-worker").pk,
            returned_ids,
        )

    def test_officer_cannot_create_or_manage_staff(self):
        officer = self.create_user("officer", User.Roles.OFFICER)
        self.client.force_authenticate(officer)

        response = self.client.get(reverse("staff-list"))
        self.assertEqual(response.status_code, 403)

        response = self.client.post(
            reverse("staff-list"),
            {
                "username": "new-worker",
                "email": "new-worker@example.com",
                "password": "StrongPass123!",
                "role": User.Roles.FIELD_WORKER,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_citizen_cannot_access_staff_or_privileged_user_lists(self):
        citizen = self.create_user("citizen", User.Roles.CITIZEN)
        self.client.force_authenticate(citizen)

        for endpoint in ("staff-list", "officer-list", "field-worker-list"):
            with self.subTest(endpoint=endpoint):
                response = self.client.get(reverse(endpoint))
                self.assertEqual(response.status_code, 403)
