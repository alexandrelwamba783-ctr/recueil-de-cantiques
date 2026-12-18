from django.contrib import admin

from .models import Favori


@admin.register(Favori)
class AdminFavori(admin.ModelAdmin):
    list_display = ("utilisateur", "cantique", "cree_le")
    search_fields = ("utilisateur__identifiant", "cantique__titre")
