import tempfile
from io import BytesIO
from urllib.parse import urlsplit

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from PIL import Image
from rest_framework.test import APITestCase

from .models import Issue


User = get_user_model()


class IssueStaffAssignmentTests(APITestCase):
    def setUp(self):
        self.admin = self.create_user("admin", User.Roles.ADMIN)
        self.officer = self.create_user("officer", User.Roles.OFFICER)
        self.other_officer = self.create_user("other-officer", User.Roles.OFFICER)
        self.citizen = self.create_user("citizen", User.Roles.CITIZEN)
        self.other_citizen = self.create_user("other-citizen", User.Roles.CITIZEN)
        self.worker = self.create_user(
            "worker", User.Roles.FIELD_WORKER, officer=self.officer
        )
        self.other_worker = self.create_user(
            "other-worker", User.Roles.FIELD_WORKER, officer=self.other_officer
        )
        self.issue = self.create_issue(assigned_officer=self.officer)
        self.other_issue = self.create_issue(assigned_officer=self.other_officer)

    def create_user(self, username, role, officer=None, is_active=True):
        return User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password="StrongPass123!",
            role=role,
            officer=officer,
            is_active=is_active,
        )

    def create_issue(self, assigned_officer=None, assigned_to=None, reporter=None):
        if reporter is None:
            reporter = self.create_user(
                f"reporter-{Issue.objects.count()}-{User.objects.count()}",
                User.Roles.CITIZEN,
            )
        return Issue.objects.create(
            reporter=reporter,
            title="Street light out",
            description="A street light is not working.",
            latitude="40.712800",
            longitude="-74.006000",
            assigned_officer=assigned_officer,
            assigned_to=assigned_to,
        )

    def test_officer_sees_only_issues_assigned_to_them(self):
        self.client.force_authenticate(self.officer)

        response = self.client.get(reverse("issue-list"))
        detail_response = self.client.get(
            reverse("issue-detail", kwargs={"pk": self.other_issue.pk})
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["id"] for item in response.data], [str(self.issue.pk)])
        self.assertEqual(detail_response.status_code, 404)

    def test_officer_can_assign_only_active_linked_workers_to_own_issues(self):
        self.client.force_authenticate(self.officer)

        response = self.client.patch(
            reverse("issue-detail", kwargs={"pk": self.issue.pk}),
            {"assigned_to": self.worker.pk},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.issue.refresh_from_db()
        self.assertEqual(self.issue.assigned_to_id, self.worker.pk)

        response = self.client.patch(
            reverse("issue-detail", kwargs={"pk": self.issue.pk}),
            {"assigned_to": self.other_worker.pk},
            format="json",
        )
        self.assertEqual(response.status_code, 403)
        response = self.client.patch(
            reverse("issue-detail", kwargs={"pk": self.issue.pk}),
            {"assigned_officer": self.other_officer.pk},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

        response = self.client.patch(
            reverse("issue-detail", kwargs={"pk": self.issue.pk}),
            {"assigned_officer": self.other_officer.pk},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_admin_can_assign_and_reassign_issue_officers(self):
        self.client.force_authenticate(self.admin)

        mismatched_worker_response = self.client.patch(
            reverse("issue-detail", kwargs={"pk": self.issue.pk}),
            {
                "assigned_officer": self.officer.pk,
                "assigned_to": self.other_worker.pk,
            },
            format="json",
        )
        self.assertEqual(mismatched_worker_response.status_code, 400)

        response = self.client.patch(
            reverse("issue-detail", kwargs={"pk": self.issue.pk}),
            {
                "assigned_officer": self.officer.pk,
                "assigned_to": self.worker.pk,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.issue.refresh_from_db()
        self.assertEqual(self.issue.assigned_officer_id, self.officer.pk)
        self.assertEqual(self.issue.assigned_to_id, self.worker.pk)

        response = self.client.patch(
            reverse("issue-detail", kwargs={"pk": self.issue.pk}),
            {"assigned_officer": self.other_officer.pk},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.issue.refresh_from_db()
        self.assertEqual(self.issue.assigned_officer_id, self.other_officer.pk)
        self.assertIsNone(self.issue.assigned_to_id)

    def test_officer_cannot_assign_inactive_worker_or_delete_issue(self):
        inactive_worker = self.create_user(
            "inactive-worker",
            User.Roles.FIELD_WORKER,
            officer=self.officer,
            is_active=False,
        )
        self.client.force_authenticate(self.officer)

        response = self.client.patch(
            reverse("issue-detail", kwargs={"pk": self.issue.pk}),
            {"assigned_to": inactive_worker.pk},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

        response = self.client.delete(
            reverse("issue-detail", kwargs={"pk": self.issue.pk})
        )
        self.assertEqual(response.status_code, 403)

    def test_field_worker_sees_and_updates_only_assigned_tasks(self):
        self.issue.assigned_to = self.worker
        self.issue.save(update_fields=["assigned_to"])
        self.client.force_authenticate(self.worker)

        response = self.client.get(reverse("issue-list"))
        detail_response = self.client.get(
            reverse("issue-detail", kwargs={"pk": self.other_issue.pk})
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["id"] for item in response.data], [str(self.issue.pk)])
        self.assertNotIn("ai_classification", response.data[0])
        self.assertNotIn("ai_confidence_score", response.data[0])
        self.assertNotIn("ai_approved", response.data[0])
        self.assertEqual(detail_response.status_code, 404)

        response = self.client.patch(
            reverse("issue-detail", kwargs={"pk": self.issue.pk}),
            {"assigned_to": self.other_worker.pk},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_field_worker_must_upload_proof_to_resolve_assigned_task(self):
        self.issue.assigned_to = self.worker
        self.issue.save(update_fields=["assigned_to"])
        self.client.force_authenticate(self.worker)
        issue_url = reverse("issue-detail", kwargs={"pk": self.issue.pk})

        response = self.client.patch(
            issue_url,
            {"status": Issue.Status.RESOLVED},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        response = self.client.patch(
            issue_url,
            {"status": Issue.Status.IN_PROGRESS},
            format="json",
        )
        self.assertEqual(response.status_code, 200)

        proof_file = BytesIO()
        Image.new("RGB", (2, 2), color="blue").save(proof_file, format="PNG")
        with tempfile.TemporaryDirectory() as media_root:
            with override_settings(MEDIA_ROOT=media_root):
                response = self.client.patch(
                    issue_url,
                    {
                        "status": Issue.Status.RESOLVED,
                        "resolved_image": SimpleUploadedFile(
                            "proof.png", proof_file.getvalue(), content_type="image/png"
                        ),
                    },
                    format="multipart",
                )

        self.assertEqual(response.status_code, 200)
        self.issue.refresh_from_db()
        self.assertEqual(self.issue.status, Issue.Status.RESOLVED)
        self.assertTrue(self.issue.resolved_image)

    def test_citizen_sees_only_own_issues_and_cannot_update_or_delete(self):
        own_issue = self.create_issue(reporter=self.citizen)
        other_issue = self.create_issue(reporter=self.other_citizen)
        self.client.force_authenticate(self.citizen)

        response = self.client.get(reverse("issue-list"))
        detail_response = self.client.get(
            reverse("issue-detail", kwargs={"pk": other_issue.pk})
        )
        update_response = self.client.patch(
            reverse("issue-detail", kwargs={"pk": own_issue.pk}),
            {"status": Issue.Status.RESOLVED},
            format="json",
        )
        delete_response = self.client.delete(
            reverse("issue-detail", kwargs={"pk": own_issue.pk})
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["id"] for item in response.data], [str(own_issue.pk)])
        self.assertNotIn("ai_classification", response.data[0])
        self.assertNotIn("ai_confidence_score", response.data[0])
        self.assertNotIn("ai_approved", response.data[0])
        self.assertEqual(detail_response.status_code, 404)
        self.assertEqual(update_response.status_code, 403)
        self.assertEqual(delete_response.status_code, 403)

        privileged_response = self.client.post(
            reverse("issue-update-ai-result", kwargs={"pk": own_issue.pk}),
            {"category": "Pothole", "confidence": 0.9},
            format="json",
        )
        self.assertEqual(privileged_response.status_code, 403)

    def test_citizen_issue_submission_cannot_set_privileged_fields(self):
        self.client.force_authenticate(self.citizen)

        response = self.client.post(
            reverse("issue-list"),
            {
                "reporter": self.admin.pk,
                "title": "Blocked drain",
                "description": "Water is pooling around a drain.",
                "latitude": "40.712800",
                "longitude": "-74.006000",
                "priority": Issue.Priority.CRITICAL,
                "status": Issue.Status.RESOLVED,
                "assigned_to": self.worker.pk,
                "assigned_officer": self.officer.pk,
                "ai_approved": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        issue = Issue.objects.get(pk=response.data["id"])
        self.assertEqual(issue.reporter_id, self.citizen.pk)
        self.assertEqual(issue.status, Issue.Status.OPEN)
        self.assertEqual(issue.priority, Issue.Priority.MEDIUM)
        self.assertIsNone(issue.assigned_to_id)
        self.assertIsNone(issue.assigned_officer_id)
        self.assertIsNone(issue.ai_approved)

        self.client.force_authenticate(self.admin)
        admin_response = self.client.get(reverse("issue-list"))
        self.assertIn("ai_classification", admin_response.data[0])
        self.assertIn("ai_confidence_score", admin_response.data[0])
        self.assertIn("ai_approved", admin_response.data[0])


class ResolutionEvidenceAccessTests(APITestCase):
    def setUp(self):
        self.media_dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.media_dir.cleanup)
        media_override = override_settings(MEDIA_ROOT=self.media_dir.name)
        media_override.enable()
        self.addCleanup(media_override.disable)

        self.admin = self.create_user("proof-admin", User.Roles.ADMIN)
        self.officer = self.create_user("proof-officer", User.Roles.OFFICER)
        self.other_officer = self.create_user(
            "proof-other-officer", User.Roles.OFFICER
        )
        self.worker = self.create_user(
            "proof-worker", User.Roles.FIELD_WORKER, officer=self.officer
        )
        self.other_worker = self.create_user(
            "proof-other-worker",
            User.Roles.FIELD_WORKER,
            officer=self.other_officer,
        )
        self.citizen = self.create_user("proof-citizen", User.Roles.CITIZEN)
        self.other_citizen = self.create_user(
            "proof-other-citizen", User.Roles.CITIZEN
        )

        self.issue = self.create_issue(
            self.citizen, self.officer, self.worker, "own-proof.png"
        )
        self.other_issue = self.create_issue(
            self.other_citizen,
            self.other_officer,
            self.other_worker,
            "other-proof.png",
        )

    def create_user(self, username, role, officer=None):
        return User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password="StrongPass123!",
            role=role,
            officer=officer,
        )

    def create_issue(self, reporter, officer, worker, proof_name):
        issue = Issue.objects.create(
            reporter=reporter,
            title="Completed road repair",
            description="The damaged road was repaired.",
            latitude="40.712800",
            longitude="-74.006000",
            status=Issue.Status.RESOLVED,
            assigned_officer=officer,
            assigned_to=worker,
        )
        proof = BytesIO()
        Image.new("RGB", (2, 2), color="blue").save(proof, format="PNG")
        issue.resolved_image.save(
            proof_name,
            ContentFile(proof.getvalue()),
            save=True,
        )
        return issue

    def issue_detail_url(self, issue):
        return reverse("issue-detail", kwargs={"pk": issue.pk})

    def protected_image_path(self, response_data):
        return urlsplit(response_data["resolved_image"]).path

    def test_proof_is_retrievable_by_each_authorized_role(self):
        for user in (self.admin, self.officer, self.worker, self.citizen):
            with self.subTest(role=user.role):
                self.client.force_authenticate(user)
                response = self.client.get(self.issue_detail_url(self.issue))

                self.assertEqual(response.status_code, 200)
                self.assertIn(
                    "/media/resolved_issues/",
                    response.data["resolved_image"],
                )
                image_response = self.client.get(
                    self.protected_image_path(response.data)
                )
                try:
                    self.assertEqual(image_response.status_code, 200)
                    self.assertEqual(
                        b"".join(image_response.streaming_content)[:8],
                        b"\x89PNG\r\n\x1a\n",
                    )
                finally:
                    image_response.close()

        self.client.force_authenticate(self.admin)
        admin_response = self.client.get(self.issue_detail_url(self.other_issue))
        self.assertEqual(admin_response.status_code, 200)
        image_response = self.client.get(
            self.protected_image_path(admin_response.data)
        )
        try:
            self.assertEqual(image_response.status_code, 200)
        finally:
            image_response.close()

    def test_citizen_cannot_retrieve_another_citizens_proof(self):
        self.client.force_authenticate(self.other_citizen)

        issue_response = self.client.get(self.issue_detail_url(self.issue))
        image_response = self.client.get(
            f"/media/{self.issue.resolved_image.name}"
        )

        self.assertEqual(issue_response.status_code, 404)
        self.assertEqual(image_response.status_code, 404)

    def test_citizen_cannot_replace_resolution_proof(self):
        original_image = self.issue.resolved_image.name
        replacement = SimpleUploadedFile(
            "replacement.png",
            b"not-an-image",
            content_type="image/png",
        )
        self.client.force_authenticate(self.citizen)

        response = self.client.patch(
            self.issue_detail_url(self.issue),
            {"resolved_image": replacement},
            format="multipart",
        )

        self.assertEqual(response.status_code, 403)
        self.issue.refresh_from_db()
        self.assertEqual(self.issue.resolved_image.name, original_image)
