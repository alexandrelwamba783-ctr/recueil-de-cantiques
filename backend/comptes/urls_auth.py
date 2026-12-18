from django.urls import path

from .views import ConnexionVue, InscriptionVue, MoiVue, RafraichirVue

urlpatterns = [
    path("inscription/", InscriptionVue.as_view(), name="inscription"),
    path("connexion/", ConnexionVue.as_view(), name="connexion"),
    path("rafraichir/", RafraichirVue.as_view(), name="rafraichir"),
    path("moi/", MoiVue.as_view(), name="moi"),
]
