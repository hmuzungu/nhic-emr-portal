from rest_framework import serializers
from .models import UploadRecord


class UploadRecordSerializer(serializers.ModelSerializer):
    file_size_human = serializers.ReadOnlyField()
    facility_name = serializers.SerializerMethodField()
    facility_code = serializers.SerializerMethodField()

    class Meta:
        model = UploadRecord
        fields = [
            'id',
            'facility',
            'facility_name',
            'facility_code',
            'filename',
            'file_size_bytes',
            'file_size_human',
            'emr_type',
            'dump_date',
            'received_at',
            'status',
            'failure_reason',
            'checksum_md5',
        ]
        read_only_fields = fields

    def get_facility_name(self, obj):
        return obj.facility.name

    def get_facility_code(self, obj):
        return obj.facility.code
