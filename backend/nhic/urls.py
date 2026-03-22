"""
URL configuration for the NHIC portal backend.
"""
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('apps.accounts.urls')),
    path('api/', include('apps.facilities.urls')),
    path('api/', include('apps.uploads.urls')),
]
