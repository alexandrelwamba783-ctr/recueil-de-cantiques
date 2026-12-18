"""Routage principal du projet."""
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("comptes.urls_auth")),
    path("api/cantiques/", include("cantiques.urls")),
    path("api/categories/", include("cantiques.urls_categories")),
    path("api/favoris/", include("favoris.urls")),
    path("api/membres/", include("comptes.urls_membres")),
]
