"""Réglages utilisés uniquement par la suite de tests (hachage rapide)."""
from .settings import *  # noqa: F401,F403

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]
