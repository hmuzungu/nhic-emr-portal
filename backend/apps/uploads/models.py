"""
UploadRecord model — one row per .sql.gz file detected by scan_drops.
"""
from django.db import models


class UploadRecord(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        PROCESSED = 'processed', 'Processed'
        FAILED = 'failed', 'Failed'

    facility = models.ForeignKey(
        'facilities.Facility',
        on_delete=models.CASCADE,
        related_name='uploads',
    )
    filename = models.CharField(max_length=255)
    file_path = models.CharField(max_length=1024, help_text='Absolute path on the server.')
    file_size_bytes = models.BigIntegerField(default=0)
    emr_type = models.CharField(max_length=20, blank=True)
    dump_date = models.DateField(null=True, blank=True, help_text='Date parsed from filename.')
    received_at = models.DateTimeField(auto_now_add=True, help_text='When cron first detected this file.')
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    failure_reason = models.TextField(blank=True, null=True)
    checksum_md5 = models.CharField(max_length=32, blank=True)

    class Meta:
        verbose_name = 'Upload Record'
        verbose_name_plural = 'Upload Records'
        ordering = ['-received_at']
        # Prevent duplicate ingestion of the same file
        unique_together = [('facility', 'filename')]

    def __str__(self):
        return self.filename

    @property
    def file_size_human(self):
        size = self.file_size_bytes
        for unit in ['B', 'KB', 'MB', 'GB']:
            if size < 1024:
                return f'{size:.1f} {unit}'
            size /= 1024
        return f'{size:.1f} TB'
