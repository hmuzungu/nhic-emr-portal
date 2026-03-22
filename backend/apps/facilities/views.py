"""
Facility API views.
"""
import logging

from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from .models import Facility
from .permissions import IsNHICAdmin
from .serializers import FacilitySerializer, FacilityCreateSerializer

logger = logging.getLogger(__name__)


class FacilityViewSet(ModelViewSet):
    """
    CRUD for facilities.
    - GET list/detail: admin only
    - POST (create): admin only
    - PATCH (update): admin only
    - nested: GET /{id}/uploads/
    """
    queryset = Facility.objects.select_related('portal_user').prefetch_related('uploads')
    http_method_names = ['get', 'post', 'patch', 'head', 'options']

    def get_permissions(self):
        if self.action in ['list', 'create', 'partial_update']:
            return [IsNHICAdmin()]
        # retrieve and uploads action: authenticated users (facility sees own)
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.action == 'create':
            return FacilityCreateSerializer
        return FacilitySerializer

    def retrieve(self, request, *args, **kwargs):
        facility = self.get_object()
        # Facility users can only see their own facility
        if request.user.is_facility_user:
            if not hasattr(request.user, 'facility') or request.user.facility.pk != facility.pk:
                return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        return super().retrieve(request, *args, **kwargs)

    @action(detail=True, methods=['get'], url_path='uploads')
    def uploads(self, request, pk=None):
        from apps.uploads.models import UploadRecord
        from apps.uploads.serializers import UploadRecordSerializer

        facility = self.get_object()

        # Facility users can only see their own uploads
        if request.user.is_facility_user:
            if not hasattr(request.user, 'facility') or request.user.facility.pk != facility.pk:
                return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        records = UploadRecord.objects.filter(facility=facility).order_by('-received_at')
        serializer = UploadRecordSerializer(records, many=True)
        return Response(serializer.data)
