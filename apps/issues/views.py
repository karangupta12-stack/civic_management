import logging
import mimetypes

from django.http import FileResponse
from django.shortcuts import get_object_or_404

# Create your views here.
from rest_framework import viewsets, permissions
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.views import APIView
from .models import Issue
from .serializers import IssueSerializer
from rest_framework.decorators import action
from rest_framework.response import Response
from .ai_logic import classify_issues_image


logger = logging.getLogger(__name__)


def visible_issues_for_user(user):
    issues = Issue.objects.select_related(
        'reporter', 'assigned_to', 'assigned_officer'
    ).order_by('-created_at')

    if user.role == 'ADMIN':
        return issues
    if user.role == 'OFFICER':
        return issues.filter(assigned_officer=user)
    if user.role == 'FIELD_WORKER':
        return issues.filter(assigned_to=user)
    return issues.filter(reporter=user)


class ResolutionEvidenceView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, image_path):
        issue = get_object_or_404(
            visible_issues_for_user(request.user),
            resolved_image=f'resolved_issues/{image_path}',
        )

        try:
            image_file = issue.resolved_image.open('rb')
        except FileNotFoundError as error:
            raise NotFound('Resolution evidence file not found.') from error

        content_type = mimetypes.guess_type(issue.resolved_image.name)[0]
        response = FileResponse(
            image_file,
            content_type=content_type or 'application/octet-stream',
        )
        response['Cache-Control'] = 'private, no-store'
        return response


class IssueViewSet(viewsets.ModelViewSet):
    queryset = Issue.objects.all().order_by('-created_at')
    serializer_class = IssueSerializer
    permission_classes = [permissions.IsAuthenticated] # Sirf logged-in user hi issue daal sakta hai

    def _is_admin_or_officer(self, user):
        return user.role in ['ADMIN', 'OFFICER']

    def _is_admin(self, user):
        return user.role == 'ADMIN'

    def _is_field_worker(self, user):
        return user.role == 'FIELD_WORKER'

    def _validate_update_request(self, request):
        user = request.user

        if self._is_admin(user):
            return

        if user.role == 'OFFICER':
            allowed_fields = {'status', 'assigned_to', 'resolved_image'}
            disallowed_fields = set(request.data.keys()) - allowed_fields
            if disallowed_fields:
                raise PermissionDenied(
                    "Officers can only update their assigned issues and assign linked field workers."
                )
            return

        if self._is_field_worker(user):
            allowed_fields = {'status', 'resolved_image'}
            incoming_fields = set(request.data.keys())
            disallowed_fields = incoming_fields - allowed_fields

            if disallowed_fields:
                raise PermissionDenied("Field workers can only update task status and proof image.")

            next_status = request.data.get('status')
            if next_status and next_status not in [Issue.Status.IN_PROGRESS, Issue.Status.RESOLVED]:
                raise ValidationError({"status": "Field workers can only move tasks to In Progress or Resolved."})

            return

        raise PermissionDenied("Citizens cannot update submitted issues.")

    def perform_create(self, serializer):
        instance = serializer.save(
            reporter=self.request.user,
            status=Issue.Status.OPEN,
            priority=Issue.Priority.MEDIUM,
            assigned_to=None,
            assigned_officer=None,
            resolved_image=None,
            ai_approved=None,
        )

        if instance.image:
            try:
                label, score = classify_issues_image(instance.image.path)
                instance.ai_classification = label
                instance.ai_confidence_score = score
                instance.save()
            except Exception:
                logger.exception("AI classification failed for issue %s", instance.pk)

    def update(self, request, *args, **kwargs):
        self._validate_update_request(request)
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        self._validate_update_request(request)
        return super().partial_update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        if not self._is_admin(request.user):
            raise PermissionDenied("Only Super Admins can delete issues.")

        return super().destroy(request, *args, **kwargs)

    def perform_update(self, serializer):
        validated_data = serializer.validated_data
        issue = serializer.instance

        if (
            self._is_field_worker(self.request.user)
            and validated_data.get('status') == Issue.Status.RESOLVED
            and not validated_data.get('resolved_image', issue.resolved_image)
        ):
            raise ValidationError({
                'resolved_image': 'Upload resolution proof before resolving this task.'
            })

        assignment_fields = {'assigned_officer', 'assigned_to'}

        if assignment_fields.intersection(validated_data):
            officer = validated_data.get('assigned_officer', issue.assigned_officer)
            worker = validated_data.get('assigned_to', issue.assigned_to)

            if self._is_admin(self.request.user):
                if worker and (
                    officer is None
                    or not officer.is_active
                    or worker.officer_id != officer.pk
                ):
                    if 'assigned_officer' in validated_data and 'assigned_to' not in validated_data:
                        validated_data['assigned_to'] = None
                    else:
                        raise ValidationError({
                            'assigned_to': 'The field worker must report to the assigned active officer.'
                        })
            elif self.request.user.role == 'OFFICER' and worker:
                if worker.officer_id != self.request.user.pk:
                    raise PermissionDenied(
                        "Officers can only assign field workers linked to them."
                    )

        serializer.save()
    
    @action(detail=True, methods=['post'], url_path='update-ai-result')
    def update_ai_result(self, request, pk=None):
        if not self._is_admin_or_officer(request.user):
            raise PermissionDenied("Only admins and officers can validate AI results.")

        issue = self.get_object()
        
        # AI ye data bhejega: { "category": "Pothole", "confidence": 0.95, "priority": "HIGH" }
        ai_data = request.data
        
        issue.ai_classification = ai_data.get('category')
        issue.ai_confidence_score = ai_data.get('confidence')
        
        # Agar confidence high hai, to priority auto-set kar do
        if ai_data.get('priority'):
            issue.priority = ai_data.get('priority')
            
        issue.save()
        
        return Response(self.get_serializer(issue).data)
    
    def get_queryset(self):
        return visible_issues_for_user(self.request.user)
