from django.contrib import admin
from .models import UploadRecord


@admin.register(UploadRecord)
class UploadRecordAdmin(admin.ModelAdmin):
    list_display = ['filename', 'facility', 'emr_type', 'dump_date', 'received_at', 'status', 'file_size_human']
    list_filter = ['status', 'emr_type', 'facility']
    search_fields = ['filename', 'facility__code', 'facility__name']
    readonly_fields = ['received_at', 'checksum_md5', 'file_size_human']
    date_hierarchy = 'received_at'
