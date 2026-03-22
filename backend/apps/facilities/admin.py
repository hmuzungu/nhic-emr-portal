from django.contrib import admin
from .models import Facility


@admin.register(Facility)
class FacilityAdmin(admin.ModelAdmin):
    list_display = ['code', 'name', 'emr', 'district', 'facility_type', 'sftp_provisioned', 'compliance_status', 'created_at']
    list_filter = ['emr', 'facility_type', 'sftp_provisioned', 'district']
    search_fields = ['code', 'name', 'focal_person_name', 'focal_person_email']
    readonly_fields = ['created_at', 'compliance_status', 'last_upload_date', 'next_due_date']
