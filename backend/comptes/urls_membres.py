from django.urls import path

from .views import ListeMembresVue, ReinitialisationMotDePasseVue

urlpatterns = [
    path("", ListeMembresVue.as_view(), name="liste-membres"),
    path(
        "<int:pk>/mot-de-passe/",
        ReinitialisationMotDePasseVue.as_view(),
        name="reinitialisation-mot-de-passe",
    ),
]
