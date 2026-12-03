from django.shortcuts import render
# Create your views here.
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Q
from apps.issues.models import Issue

class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role == 'ADMIN':
            issues = Issue.objects.all()
        elif request.user.role == 'OFFICER':
            issues = Issue.objects.filter(assigned_officer=request.user)
        elif request.user.role == 'FIELD_WORKER':
            issues = Issue.objects.filter(assigned_to=request.user)
        else:
            issues = Issue.objects.filter(reporter=request.user)

        # 1. Total Counts — UPPERCASE use karo (database mein aise hi hai)
        total_issues = issues.count()
        resolved_issues = issues.filter(status='RESOLVED').count()
        pending_issues = issues.filter(status='OPEN').count()
        in_progress_issues = issues.filter(status='IN_PROGRESS').count()
        rejected_issues = issues.filter(status='REJECTED').count()

        # 2. Status Breakdown
        # FIX: count=Count('id') — 'count' lowercase ZAROORI hai
        # Capital 'Count' hone par frontend item.count nahi dhundh pa raha tha
        status_breakdown = issues.values('status').annotate(count=Count('id'))

        # 3. Priority Breakdown — same fix, lowercase 'count'
        priority_counts = issues.values('priority').annotate(count=Count('id'))

        return Response({
            "total_issues": total_issues,
            "resolved_issues": resolved_issues,
            "pending_issues": pending_issues,
            "in_progress_issues": in_progress_issues,
            "rejected_issues": rejected_issues,
            "status_breakdown": status_breakdown,   # Key name frontend se match
            "priority_counts": priority_counts,
            "massage": "Dashboard statistics fetched successfully."
        })