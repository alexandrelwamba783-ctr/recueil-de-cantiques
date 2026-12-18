from django.contrib import admin

from .models import Utilisateur


@admin.register(Utilisateur)
class AdminUtilisateur(admin.ModelAdmin):
    list_display = ("identifiant", "prenom", "nom", "postnom", "role", "is_active")
    list_filter = ("role", "is_active", "is_staff")
    search_fields = ("identifiant", "prenom", "nom", "postnom")
    ordering = ("prenom", "nom")
    readonly_fields = ("date_inscription", "session_version")
