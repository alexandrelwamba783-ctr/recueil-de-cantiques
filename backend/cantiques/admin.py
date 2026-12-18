from django.contrib import admin

from .models import Cantique


@admin.register(Cantique)
class AdminCantique(admin.ModelAdmin):
    list_display = ("numero", "titre", "categorie", "langue", "publie_par", "modifie_le")
    list_filter = ("categorie", "langue")
    search_fields = ("numero", "titre")
    ordering = ("numero",)
    readonly_fields = ("cree_le", "modifie_le")
