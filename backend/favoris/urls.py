from django.urls import path

from .views import FavoriCantiqueVue, ListeFavorisVue

urlpatterns = [
    path("", ListeFavorisVue.as_view(), name="liste-favoris"),
    path("<int:cantique_id>/", FavoriCantiqueVue.as_view(), name="favori-cantique"),
]
