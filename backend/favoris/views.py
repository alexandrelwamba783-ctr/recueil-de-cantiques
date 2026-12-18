from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from cantiques.models import Cantique
from cantiques.serializers import CantiqueSerializer

from .models import Favori


class ListeFavorisVue(generics.ListAPIView):
    """Liste des cantiques favoris du compte connecté, avec leurs paroles."""

    permission_classes = [IsAuthenticated]
    serializer_class = CantiqueSerializer

    def get_queryset(self):
        return (
            Cantique.objects.filter(favoris__utilisateur=self.request.user)
            .select_related("publie_par")
            .order_by("numero")
        )


class FavoriCantiqueVue(APIView):
    """Ajoute (PUT) ou retire (DELETE) un favori pour le compte connecté."""

    permission_classes = [IsAuthenticated]

    def put(self, request, cantique_id):
        cantique = get_object_or_404(Cantique, pk=cantique_id)
        favori, cree = Favori.objects.get_or_create(
            utilisateur=request.user, cantique=cantique
        )
        statut = status.HTTP_201_CREATED if cree else status.HTTP_200_OK
        return Response(
            {"cantique": cantique.id, "favori": True},
            status=statut,
        )

    def delete(self, request, cantique_id):
        Favori.objects.filter(
            utilisateur=request.user, cantique_id=cantique_id
        ).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
