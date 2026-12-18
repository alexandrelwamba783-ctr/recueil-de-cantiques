from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView

from comptes.permissions import EstAdministrateur

from .models import Cantique, Categorie
from .serializers import CantiqueSerializer, CategorieSerializer

METHODES_ADMIN = {"POST", "PUT", "PATCH", "DELETE"}


class PermissionCantique(EstAdministrateur):
    """Lecture pour tout compte connecté, écriture pour les administrateurs."""

    def has_permission(self, request, view):
        if request.method in METHODES_ADMIN:
            return super().has_permission(request, view)
        return bool(request.user and request.user.is_authenticated)


class ListeCantiquesVue(generics.ListCreateAPIView):
    serializer_class = CantiqueSerializer
    permission_classes = [PermissionCantique]
    queryset = Cantique.objects.select_related("publie_par").order_by("numero")

    def perform_create(self, serializer):
        serializer.save(publie_par=self.request.user)


class DetailCantiqueVue(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CantiqueSerializer
    permission_classes = [PermissionCantique]
    queryset = Cantique.objects.select_related("publie_par").all()
    http_method_names = ["get", "patch", "delete", "head", "options"]


class PermissionCategorie(EstAdministrateur):
    """Lecture pour tout compte connecté, écriture pour les administrateurs."""

    def has_permission(self, request, view):
        if request.method in METHODES_ADMIN:
            return super().has_permission(request, view)
        return bool(request.user and request.user.is_authenticated)


class ListeCategoriesVue(generics.ListCreateAPIView):
    serializer_class = CategorieSerializer
    permission_classes = [PermissionCategorie]
    queryset = Categorie.objects.order_by("nom")


class DetailCategorieVue(generics.DestroyAPIView):
    serializer_class = CategorieSerializer
    permission_classes = [PermissionCategorie]
    queryset = Categorie.objects.all()

    def perform_destroy(self, instance):
        if Cantique.objects.filter(categorie__iexact=instance.nom).exists():
            raise ValidationError(
                {"nom": "Cette catégorie est utilisée par des cantiques. "
                        "Retirez-la d'abord de ces cantiques."}
            )
        super().perform_destroy(instance)


class AudioCantiqueVue(APIView):
    """Sert le MP3 uniquement à un compte connecté (aucune URL publique)."""

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        cantique = get_object_or_404(Cantique, pk=pk)
        if not cantique.audio:
            raise Http404("Ce cantique n'a pas de fichier audio.")
        try:
            fichier = cantique.audio.open("rb")
        except FileNotFoundError:
            raise Http404("Le fichier audio est introuvable.")
        reponse = FileResponse(fichier, content_type="audio/mpeg")
        reponse["Content-Disposition"] = (
            f'inline; filename="cantique-{cantique.numero}.mp3"'
        )
        reponse["Cache-Control"] = "private, no-store"
        return reponse
