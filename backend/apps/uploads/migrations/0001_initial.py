"""
Initial migration for UploadRecord model.
"""
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('facilities', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='UploadRecord',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('filename', models.CharField(max_length=255)),
                ('file_path', models.CharField(
                    help_text='Absolute path on the server.',
                    max_length=1024,
                )),
                ('file_size_bytes', models.BigIntegerField(default=0)),
                ('emr_type', models.CharField(blank=True, max_length=20)),
                ('dump_date', models.DateField(
                    blank=True,
                    help_text='Date parsed from filename.',
                    null=True,
                )),
                ('received_at', models.DateTimeField(
                    auto_now_add=True,
                    help_text='When cron first detected this file.',
                )),
                ('status', models.CharField(
                    choices=[('pending', 'Pending'), ('processed', 'Processed'), ('failed', 'Failed')],
                    default='pending',
                    max_length=20,
                )),
                ('failure_reason', models.TextField(blank=True, null=True)),
                ('checksum_md5', models.CharField(blank=True, max_length=32)),
                ('facility', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='uploads',
                    to='facilities.facility',
                )),
            ],
            options={
                'verbose_name': 'Upload Record',
                'verbose_name_plural': 'Upload Records',
                'ordering': ['-received_at'],
            },
        ),
        migrations.AlterUniqueTogether(
            name='uploadrecord',
            unique_together={('facility', 'filename')},
        ),
    ]
