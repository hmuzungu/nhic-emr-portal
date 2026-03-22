"""
Facility model — represents a health facility registered in NHIC portal.
"""
from django.conf import settings
from django.db import models
from django.utils import timezone


class Facility(models.Model):
    class EMR(models.TextChoices):
        OPENMRS = 'openmrs', 'OpenMRS'
        OPENCLINIC = 'openclinic', 'OpenClinic'
        GITWE_HS = 'gitwe_hs', 'Gitwe HS'
        CARE_MAX_PRO = 'care_max_pro', 'Care Max Pro'
        SISOFT = 'sisoft', 'Sisoft System'
        EBUZIMA = 'ebuzima', 'eBuzima'
        OTHER = 'other', 'Other'

    class FacilityType(models.TextChoices):
        HEALTH_CENTER = 'health_center', 'Health Center'
        DISTRICT_HOSPITAL = 'district_hospital', 'District Hospital'
        PROVINCIAL = 'provincial', 'Provincial Hospital'
        NATIONAL_TEACHING = 'national_teaching', 'National Teaching Hospital'
        LEVEL2_TEACHING = 'level2_teaching', 'Level 2 Teaching Hospital'
        REFERRAL = 'referral', 'Referral Hospital'
        SPECIALIZED = 'specialized', 'Specialized Hospital'
        PRIVATE_HOSPITAL = 'private_hospital', 'Private Hospital'
        PRIVATE_CLINIC = 'private_clinic', 'Private Clinic'

    class Ownership(models.TextChoices):
        PUBLIC = 'public', 'Public'
        PRIVATE = 'private', 'Private'
        FAITH_BASED = 'faith_based', 'Faith Based'

    hmis_id = models.CharField(max_length=50, unique=True, blank=True, default='')
    fosa_id = models.CharField(max_length=20, blank=True, default='')
    code = models.CharField(
        max_length=20,
        unique=True,
        help_text='Short facility code — also used as the SFTP username.',
    )
    name = models.CharField(max_length=255)
    emr = models.CharField(max_length=30, choices=EMR.choices)
    province = models.CharField(max_length=100, blank=True, default='')
    district = models.CharField(max_length=100)
    sector = models.CharField(max_length=100, blank=True, default='')
    facility_type = models.CharField(max_length=30, choices=FacilityType.choices)
    facility_ownership = models.CharField(
        max_length=20, choices=Ownership.choices, blank=True, default=''
    )

    focal_person_name = models.CharField(max_length=255, blank=True, default='')
    focal_person_email = models.EmailField(blank=True, default='')
    focal_person_phone = models.CharField(max_length=30, blank=True)

    sftp_provisioned = models.BooleanField(default=False)
    portal_user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='facility',
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Facility'
        verbose_name_plural = 'Facilities'
        ordering = ['name']

    def __str__(self):
        return f'{self.code} — {self.name}'

    # ------------------------------------------------------------------
    # Compliance helpers
    # ------------------------------------------------------------------
    @property
    def compliance_status(self):
        """
        Return one of: 'compliant', 'overdue', 'never'.
        Based on the most recent upload record's dump_date.
        """
        latest = self.uploads.order_by('-dump_date').first()
        if latest is None:
            return 'never'
        delta = (timezone.now().date() - latest.dump_date).days
        if delta <= 30:
            return 'compliant'
        if delta <= 60:
            return 'overdue'
        return 'never'

    @property
    def last_upload_date(self):
        latest = self.uploads.order_by('-dump_date').first()
        return latest.dump_date if latest else None

    @property
    def next_due_date(self):
        last = self.last_upload_date
        if last is None:
            return None
        from datetime import timedelta
        return last + timedelta(days=30)
