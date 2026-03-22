from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import UploadRecordViewSet, DashboardStatsView

router = DefaultRouter()
router.register(r'uploads', UploadRecordViewSet, basename='upload')

urlpatterns = [
    path('', include(router.urls)),
    path('dashboard/stats/', DashboardStatsView.as_view(), name='dashboard-stats'),
]
