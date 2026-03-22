from rest_framework import serializers
from .models import Facility


class FacilitySerializer(serializers.ModelSerializer):
    compliance_status = serializers.ReadOnlyField()
    last_upload_date = serializers.ReadOnlyField()
    next_due_date = serializers.ReadOnlyField()
    portal_username = serializers.SerializerMethodField()

    class Meta:
        model = Facility
        fields = [
            'id',
            'hmis_id',
            'fosa_id',
            'code',
            'name',
            'emr',
            'province',
            'district',
            'sector',
            'facility_type',
            'facility_ownership',
            'focal_person_name',
            'focal_person_email',
            'focal_person_phone',
            'sftp_provisioned',
            'portal_user',
            'portal_username',
            'created_at',
            'compliance_status',
            'last_upload_date',
            'next_due_date',
        ]
        read_only_fields = ['id', 'created_at', 'compliance_status', 'last_upload_date', 'next_due_date']

    def get_portal_username(self, obj):
        return obj.portal_user.username if obj.portal_user else None


class FacilityCreateSerializer(serializers.ModelSerializer):
    """
    Used when an admin creates a new facility. Creates the portal user automatically.
    """
    portal_password = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = Facility
        fields = [
            'hmis_id',
            'fosa_id',
            'code',
            'name',
            'emr',
            'province',
            'district',
            'sector',
            'facility_type',
            'facility_ownership',
            'focal_person_name',
            'focal_person_email',
            'focal_person_phone',
            'sftp_provisioned',
            'portal_password',
        ]

    def validate_code(self, value):
        return value.upper()

    def create(self, validated_data):
        from apps.accounts.models import User

        password = validated_data.pop('portal_password')
        code = validated_data['code']

        # Create portal user
        user = User.objects.create_user(
            username=code.lower(),
            password=password,
            role=User.Role.FACILITY,
        )

        facility = Facility.objects.create(portal_user=user, **validated_data)
        return facility
