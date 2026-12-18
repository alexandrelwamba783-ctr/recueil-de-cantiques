from rest_framework import serializers

from cantiques.serializers import CantiqueSerializer

from .models import Favori


class FavoriSerializer(serializers.ModelSerializer):
    cantique = CantiqueSerializer(read_only=True)

    class Meta:
        model = Favori
        fields = ["id", "cantique", "cree_le"]
