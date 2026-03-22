"""
Initial migration for the Facility model.
"""
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Facility',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('code', models.CharField(
                    help_text='Short facility code — also used as the SFTP username.',
                    max_length=20,
                    unique=True,
                )),
                ('name', models.CharField(max_length=255)),
                ('emr', models.CharField(
                    choices=[('openmrs', 'OpenMRS'), ('openclinic', 'OpenClinic')],
                    max_length=20,
                )),
                ('district', models.CharField(max_length=100)),
                ('facility_type', models.CharField(
                    choices=[
                        ('district_hospital', 'District Hospital'),
                        ('provincial', 'Provincial Hospital'),
                        ('referral', 'Referral Hospital'),
                        ('specialized', 'Specialized Hospital'),
                        ('private', 'Private Facility'),
                    ],
                    max_length=30,
                )),
                ('focal_person_name', models.CharField(max_length=255)),
                ('focal_person_email', models.EmailField(max_length=254)),
                ('focal_person_phone', models.CharField(blank=True, max_length=30)),
                ('sftp_provisioned', models.BooleanField(default=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('portal_user', models.OneToOneField(
                    blank=True,
                    null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='facility',
                    to=settings.AUTH_USER_MODEL,
                )),
            ],
            options={
                'verbose_name': 'Facility',
                'verbose_name_plural': 'Facilities',
                'ordering': ['name'],
            },
        ),
    ]
