from rest_framework.permissions import BasePermission

from .models import Utilisateur


class EstAdministrateur(BasePermission):
    """Autorise uniquement les comptes dont le rôle est administrateur."""

    message = "Cette action est réservée aux administrateurs."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == Utilisateur.Role.ADMIN
        )
