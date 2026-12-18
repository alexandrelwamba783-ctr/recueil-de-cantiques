from pathlib import Path

from django.conf import settings
from rest_framework import serializers

from .models import Cantique, Categorie

TYPES_BLOC_AUTORISES = {"couplet", "refrain"}


def valider_taille_audio(fichier):
    if fichier.size > settings.TAILLE_MAX_AUDIO:
        raise serializers.ValidationError(
            "Le fichier audio dépasse la taille maximale de 10 Mo."
        )


def valider_extension_audio(fichier):
    if Path(fichier.name).suffix.lower() != ".mp3":
        raise serializers.ValidationError("Le fichier audio doit être au format MP3.")


class CategorieSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categorie
        fields = ["id", "nom", "cree_le"]
        read_only_fields = ["id", "cree_le"]

    def validate_nom(self, valeur):
        nom = valeur.strip()
        if not nom:
            raise serializers.ValidationError("Le nom de la catégorie est obligatoire.")
        ensemble = Categorie.objects.filter(nom__iexact=nom)
        if self.instance is not None:
            ensemble = ensemble.exclude(pk=self.instance.pk)
        if ensemble.exists():
            raise serializers.ValidationError("Cette catégorie existe déjà.")
        return nom


class CantiqueSerializer(serializers.ModelSerializer):
    audio = serializers.FileField(
        write_only=True,
        required=False,
        allow_null=True,
        validators=[valider_extension_audio, valider_taille_audio],
    )
    a_audio = serializers.SerializerMethodField()
    audio_version = serializers.SerializerMethodField()
    publie_par = serializers.SlugRelatedField(
        slug_field="identifiant", read_only=True
    )

    class Meta:
        model = Cantique
        fields = [
            "id",
            "numero",
            "titre",
            "auteur",
            "paroles",
            "categorie",
            "langue",
            "audio",
            "a_audio",
            "audio_version",
            "publie_par",
            "cree_le",
            "modifie_le",
        ]
        read_only_fields = ["id", "publie_par", "cree_le", "modifie_le"]
        extra_kwargs = {
            "auteur": {"required": False, "allow_blank": True},
            "categorie": {"required": False, "allow_blank": True},
            "langue": {"required": False, "allow_blank": True},
            "paroles": {"required": True},
        }

    def get_a_audio(self, obj):
        return bool(obj.audio)

    def get_audio_version(self, obj):
        # Identifiant opaque du fichier : change quand l'audio est remplacé,
        # ce qui permet au client d'invalider sa copie hors connexion.
        if not obj.audio:
            return None
        return Path(obj.audio.name).stem

    def validate_numero(self, valeur):
        if valeur < 1:
            raise serializers.ValidationError("Le numéro doit être un entier positif.")
        return valeur

    def validate_paroles(self, valeur):
        if not isinstance(valeur, list) or not valeur:
            raise serializers.ValidationError(
                "Les paroles doivent être une liste non vide de blocs."
            )
        blocs = []
        for index, bloc in enumerate(valeur, start=1):
            if not isinstance(bloc, dict):
                raise serializers.ValidationError(
                    f"Le bloc {index} doit être un objet avec « type » et « texte »."
                )
            type_bloc = bloc.get("type")
            texte = bloc.get("texte")
            if type_bloc not in TYPES_BLOC_AUTORISES:
                raise serializers.ValidationError(
                    f"Le bloc {index} doit avoir pour type « couplet » ou « refrain »."
                )
            if not isinstance(texte, str) or not texte.strip():
                raise serializers.ValidationError(
                    f"Le texte du bloc {index} est obligatoire."
                )
            blocs.append({"type": type_bloc, "texte": texte})
        return blocs
