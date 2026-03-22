from rest_framework.permissions import BasePermission


class IsNHICAdmin(BasePermission):
    """Allow access only to users with role='admin'."""

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_nhic_admin)
