"""
Management command: scan_drops
-------------------------------
Scans the EMR drop folders for new *.sql.gz files and registers them
as UploadRecord rows in the database.

Run manually:
    python manage.py scan_drops

Or via cron (every 6 hours):
    0 */6 * * * /path/to/venv/bin/python /path/to/manage.py scan_drops \
        --settings=nhic.settings.production >> /var/log/nhic/scan_drops.log 2>&1
"""
import hashlib
import logging
import os
import re
from datetime import date

from django.conf import settings
from django.core.mail import send_mail
from django.core.management.base import BaseCommand

from apps.facilities.models import Facility
from apps.uploads.models import UploadRecord

logger = logging.getLogger(__name__)

# Regex: {FACILITY_CODE}_{emr}_{YYYY-MM-DD}.sql.gz
FILENAME_RE = re.compile(
    r'^(?P<code>[A-Z]+)_(?P<emr>openmrs|openclinic)_(?P<year>\d{4})-(?P<month>\d{2})-(?P<day>\d{2})\.sql\.gz$'
)


def compute_md5(filepath: str, chunk_size: int = 8192) -> str:
    """Compute MD5 hex digest of a file without loading it all into memory."""
    h = hashlib.md5()
    with open(filepath, 'rb') as fh:
        while True:
            chunk = fh.read(chunk_size)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def send_ack_email(facility: Facility, record: UploadRecord) -> None:
    """Send acknowledgement email to the facility focal person."""
    subject = f'[NHIC] Upload received: {record.filename}'
    message = (
        f'Dear {facility.focal_person_name},\n\n'
        f'The NHIC portal has received your EMR data submission:\n\n'
        f'  Filename  : {record.filename}\n'
        f'  Dump date : {record.dump_date}\n'
        f'  File size : {record.file_size_human}\n'
        f'  Checksum  : MD5:{record.checksum_md5}\n'
        f'  Received  : {record.received_at.strftime("%Y-%m-%d %H:%M UTC")}\n\n'
        f'The file is being queued for processing. You will receive a follow-up '
        f'notification once processing is complete.\n\n'
        f'If you did not submit this file, please contact NHIC immediately at '
        f'hirwa.muzungu@moh.gov.rw.\n\n'
        f'Regards,\n'
        f'National Health Intelligence Center\n'
        f'Ministry of Health, Rwanda\n'
    )
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[facility.focal_person_email],
            fail_silently=False,
        )
        logger.info('Ack email sent to %s for file %s', facility.focal_person_email, record.filename)
    except Exception as exc:
        logger.error('Failed to send ack email for %s: %s', record.filename, exc)


class Command(BaseCommand):
    help = 'Scan SFTP drop folders and register new EMR dump files.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Log what would be ingested without writing to the database.',
        )
        parser.add_argument(
            '--facility',
            type=str,
            help='Limit scan to a single facility code.',
        )

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        target_code = options.get('facility', '').upper() if options.get('facility') else None

        base_dir = settings.EMR_DROPS_BASE_DIR
        logger.info('scan_drops started — base_dir=%s dry_run=%s', base_dir, dry_run)

        facilities = Facility.objects.all()
        if target_code:
            facilities = facilities.filter(code=target_code)
            if not facilities.exists():
                self.stderr.write(self.style.ERROR(f'No facility found with code: {target_code}'))
                return

        total_new = 0
        total_skipped = 0
        total_invalid = 0

        for facility in facilities:
            drop_dir = os.path.join(base_dir, facility.code)

            if not os.path.isdir(drop_dir):
                logger.warning('Drop dir not found for %s: %s', facility.code, drop_dir)
                continue

            logger.info('Scanning %s', drop_dir)

            try:
                entries = [e for e in os.listdir(drop_dir) if e.endswith('.sql.gz')]
            except PermissionError as exc:
                logger.error('Cannot read drop dir %s: %s', drop_dir, exc)
                continue

            for filename in sorted(entries):
                filepath = os.path.join(drop_dir, filename)

                # Already registered?
                if UploadRecord.objects.filter(facility=facility, filename=filename).exists():
                    logger.debug('Already registered, skipping: %s', filename)
                    total_skipped += 1
                    continue

                # Validate filename
                match = FILENAME_RE.match(filename)
                if not match:
                    logger.warning(
                        'Invalid filename format, skipping: %s (facility=%s)',
                        filename, facility.code,
                    )
                    total_invalid += 1
                    continue

                emr_type = match.group('emr')
                dump_date = date(
                    int(match.group('year')),
                    int(match.group('month')),
                    int(match.group('day')),
                )

                # Gather file metadata
                try:
                    file_size = os.path.getsize(filepath)
                except OSError as exc:
                    logger.error('Cannot stat %s: %s', filepath, exc)
                    continue

                if dry_run:
                    self.stdout.write(
                        f'[DRY-RUN] Would ingest: {filename} '
                        f'(facility={facility.code}, emr={emr_type}, date={dump_date})'
                    )
                    total_new += 1
                    continue

                # Compute MD5 (may take a moment for large files)
                try:
                    checksum = compute_md5(filepath)
                except OSError as exc:
                    logger.error('Cannot compute MD5 for %s: %s', filepath, exc)
                    continue

                record = UploadRecord.objects.create(
                    facility=facility,
                    filename=filename,
                    file_path=filepath,
                    file_size_bytes=file_size,
                    emr_type=emr_type,
                    dump_date=dump_date,
                    status=UploadRecord.Status.PENDING,
                    checksum_md5=checksum,
                )

                logger.info(
                    'Ingested new file: %s (facility=%s, size=%d, md5=%s)',
                    filename, facility.code, file_size, checksum,
                )
                total_new += 1

                # Send acknowledgement email
                send_ack_email(facility, record)

        summary = (
            f'scan_drops complete — '
            f'new={total_new} skipped={total_skipped} invalid={total_invalid}'
        )
        logger.info(summary)
        self.stdout.write(self.style.SUCCESS(summary))
