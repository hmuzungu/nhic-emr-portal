"""
Management command to seed facilities from the CSV data file.

Usage:
    python manage.py seed_facilities
    python manage.py seed_facilities --csv /path/to/custom.csv
    python manage.py seed_facilities --password changeme123
"""
import csv
import os

from django.core.management.base import BaseCommand

from apps.accounts.models import User
from apps.facilities.models import Facility

DEFAULT_CSV = os.path.join(
    os.path.dirname(__file__), '../../data/facilities.csv'
)

EMR_MAP = {
    'openmrs': Facility.EMR.OPENMRS,
    'openclinic': Facility.EMR.OPENCLINIC,
    'open clinic': Facility.EMR.OPENCLINIC,
    'gitwe hs': Facility.EMR.GITWE_HS,
    'care max pro': Facility.EMR.CARE_MAX_PRO,
    'sisoft-system': Facility.EMR.SISOFT,
    'sisoft system': Facility.EMR.SISOFT,
    'ebuzima': Facility.EMR.EBUZIMA,
}

FACILITY_TYPE_MAP = {
    'health center': Facility.FacilityType.HEALTH_CENTER,
    'district hospital': Facility.FacilityType.DISTRICT_HOSPITAL,
    'provincial hospital': Facility.FacilityType.PROVINCIAL,
    'national teaching hospital': Facility.FacilityType.NATIONAL_TEACHING,
    'level 2 teaching hospital': Facility.FacilityType.LEVEL2_TEACHING,
    'referral hospital': Facility.FacilityType.REFERRAL,
    'specialized hospital': Facility.FacilityType.SPECIALIZED,
    'private hospital': Facility.FacilityType.PRIVATE_HOSPITAL,
    'private clinic': Facility.FacilityType.PRIVATE_CLINIC,
}

OWNERSHIP_MAP = {
    'public': Facility.Ownership.PUBLIC,
    'private': Facility.Ownership.PRIVATE,
    'faith based': Facility.Ownership.FAITH_BASED,
    'agree': Facility.Ownership.FAITH_BASED,
}


class Command(BaseCommand):
    help = 'Seed facilities from a CSV file'

    def add_arguments(self, parser):
        parser.add_argument(
            '--csv',
            default=DEFAULT_CSV,
            help='Path to the CSV file (default: apps/facilities/data/facilities.csv)',
        )
        parser.add_argument(
            '--password',
            default='changeme123',
            help='Default portal password for created facility users',
        )

    def handle(self, *args, **options):
        csv_path = os.path.abspath(options['csv'])
        default_password = options['password']

        if not os.path.exists(csv_path):
            self.stderr.write(self.style.ERROR(f'CSV file not found: {csv_path}'))
            return

        created = updated = skipped = 0

        with open(csv_path, newline='', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            for row in reader:
                username = row['username'].strip().lower()
                code = username.upper()
                name = row['name'].strip()
                hmis_id = row['hmis_id'].strip()
                fosa_id = row['fosa_id'].strip()
                province = row['province'].strip()
                district = row['district'].strip()
                sector = row['sector'].strip()
                emr_raw = row['emr_type'].strip().lower()
                category_raw = row['facility_category'].strip().lower()
                ownership_raw = row['facility_ownership'].strip().lower()
                focal_name = row['focal_person'].strip()
                focal_email = row['email_focal'].strip()

                emr = EMR_MAP.get(emr_raw)
                if emr is None:
                    self.stderr.write(
                        self.style.WARNING(f'Unknown EMR type "{emr_raw}" for {name}, skipping.')
                    )
                    skipped += 1
                    continue

                facility_type = FACILITY_TYPE_MAP.get(category_raw)
                if facility_type is None:
                    self.stderr.write(
                        self.style.WARNING(f'Unknown facility category "{category_raw}" for {name}, skipping.')
                    )
                    skipped += 1
                    continue

                ownership = OWNERSHIP_MAP.get(ownership_raw, '')

                # Get or create portal user
                user, user_created = User.objects.get_or_create(
                    username=username,
                    defaults={'role': User.Role.FACILITY},
                )
                if user_created:
                    user.set_password(default_password)
                    user.save()

                facility, fac_created = Facility.objects.update_or_create(
                    code=code,
                    defaults={
                        'hmis_id': hmis_id,
                        'fosa_id': fosa_id,
                        'name': name,
                        'emr': emr,
                        'province': province,
                        'district': district,
                        'sector': sector,
                        'facility_type': facility_type,
                        'facility_ownership': ownership,
                        'focal_person_name': focal_name,
                        'focal_person_email': focal_email,
                        'portal_user': user,
                    },
                )

                if fac_created:
                    created += 1
                    self.stdout.write(self.style.SUCCESS(f'  Created: {code} — {name}'))
                else:
                    updated += 1
                    self.stdout.write(f'  Updated: {code} — {name}')

        self.stdout.write(
            self.style.SUCCESS(
                f'\nDone. Created={created} Updated={updated} Skipped={skipped}'
            )
        )
