"""
Custom User model for NHIC portal.
Extends AbstractUser to add a 'role' field.
"""
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """
    Custom user model with role-based access.
    Roles:
      - admin   : NHIC staff with full access
      - facility: Facility IT officer with access to their own data only
    """

    class Role(models.TextChoices):
        ADMIN = 'admin', 'NHIC Admin'
        FACILITY = 'facility', 'Facility IT Officer'

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.FACILITY,
    )

    class Meta:
        verbose_name = 'User'
        verbose_name_plural = 'Users'

    def __str__(self):
        return f'{self.username} ({self.get_role_display()})'

    @property
    def is_nhic_admin(self):
        return self.role == self.Role.ADMIN

    @property
    def is_facility_user(self):
        return self.role == self.Role.FACILITY
