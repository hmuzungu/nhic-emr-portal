"""
Upload record API views + dashboard stats endpoint.
"""
import logging
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ReadOnlyModelViewSet

from apps.facilities.models import Facility
from apps.facilities.permissions import IsNHICAdmin
from .models import UploadRecord
from .serializers import UploadRecordSerializer

logger = logging.getLogger(__name__)


class UploadRecordViewSet(ReadOnlyModelViewSet):
    """
    - Admin: sees all records, can filter by status & facility.
    - Facility user: sees only their own records.
    """
    serializer_class = UploadRecordSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = UploadRecord.objects.select_related('facility')

        if user.is_facility_user:
            if hasattr(user, 'facility'):
                qs = qs.filter(facility=user.facility)
            else:
                return UploadRecord.objects.none()
        else:
            # Admin filters
            facility_id = self.request.query_params.get('facility')
            if facility_id:
                qs = qs.filter(facility_id=facility_id)

        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        return qs.order_by('-received_at')


class DashboardStatsView(APIView):
    """
    Admin-only summary statistics for the dashboard.
    """
    permission_classes = [IsNHICAdmin]

    def get(self, request):
        all_facilities = Facility.objects.prefetch_related('uploads').all()
        total = all_facilities.count()

        compliant = 0
        overdue = 0
        never = 0

        for f in all_facilities:
            cs = f.compliance_status
            if cs == 'compliant':
                compliant += 1
            elif cs == 'overdue':
                overdue += 1
            else:
                never += 1

        # Recent uploads (last 10)
        recent_uploads = UploadRecord.objects.select_related('facility').order_by('-received_at')[:10]
        from .serializers import UploadRecordSerializer
        recent_serialized = UploadRecordSerializer(recent_uploads, many=True).data

        # Deadlines — facilities whose next due date is within the next 7 days
        from datetime import timedelta
        today = timezone.now().date()
        deadline_cutoff = today + timedelta(days=7)

        upcoming_deadlines = []
        for f in all_facilities:
            ndd = f.next_due_date
            if ndd and today <= ndd <= deadline_cutoff:
                upcoming_deadlines.append({
                    'facility_id': f.id,
                    'facility_code': f.code,
                    'facility_name': f.name,
                    'next_due_date': ndd,
                    'compliance_status': f.compliance_status,
                })

        upcoming_deadlines.sort(key=lambda x: x['next_due_date'])

        return Response({
            'total_facilities': total,
            'compliant': compliant,
            'overdue': overdue,
            'never_uploaded': never,
            'compliance_rate': round(compliant / total * 100, 1) if total else 0,
            'recent_uploads': recent_serialized,
            'upcoming_deadlines': upcoming_deadlines,
        })
