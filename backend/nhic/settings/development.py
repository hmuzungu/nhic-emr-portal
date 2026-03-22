"""
Development settings — extends base.py.
"""
from .base import *  # noqa: F401, F403

DEBUG = True

EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'

# Relax CORS in development
CORS_ALLOW_ALL_ORIGINS = True

# Allow session cookies cross-origin in dev
SESSION_COOKIE_SAMESITE = 'Lax'
SESSION_COOKIE_SECURE = False

CSRF_COOKIE_SAMESITE = 'Lax'
CSRF_COOKIE_SECURE = False
