import re
import unicodedata

from django.conf import settings
from django.contrib.auth import authenticate
from django.db import IntegrityError, transaction
from django.utils.crypto import constant_time_compare
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Utilisateur


def normaliser_composant(valeur):
    """Retire accents, espaces et ponctuation, puis passe en minuscules."""
    valeur = unicodedata.normalize("NFKD", valeur or "")
    valeur = "".join(c for c in valeur if not unicodedata.combining(c))
    valeur = valeur.lower()
    return re.sub(r"[^a-z0-9]+", "", valeur)


def jetons_pour(utilisateur):
    """Émet une paire de jetons portant la version de session du compte."""
    refresh = RefreshToken.for_user(utilisateur)
    refresh["ver"] = utilisateur.session_version
    access = refresh.access_token
    access["ver"] = utilisateur.session_version
    return {"access": str(access), "refresh": str(refresh)}


class UtilisateurSerializer(serializers.ModelSerializer):
    class Meta:
        model = Utilisateur
        fields = [
            "id",
            "identifiant",
            "prenom",
            "nom",
            "postnom",
            "role",
            "date_inscription",
        ]
        read_only_fields = fields


class InscriptionSerializer(serializers.Serializer):
    prenom = serializers.CharField(max_length=100)
    nom = serializers.CharField(max_length=100)
    postnom = serializers.CharField(
        max_length=100, required=False, allow_blank=True, default=""
    )
    mot_de_passe = serializers.CharField(write_only=True, trim_whitespace=False)
    est_administrateur = serializers.BooleanField(default=False, write_only=True)
    code_administrateur = serializers.CharField(
        write_only=True, required=False, allow_blank=True, default=""
    )

    def validate(self, attrs):
        prenom = attrs["prenom"].strip()
        nom = attrs["nom"].strip()
        postnom = (attrs.get("postnom") or "").strip()

        prenom_normalise = normaliser_composant(prenom)
        nom_normalise = normaliser_composant(nom)
        postnom_normalise = normaliser_composant(postnom)

        if not prenom_normalise:
            raise serializers.ValidationError(
                {"prenom": "Le prénom contient des caractères non valides."}
            )
        if not nom_normalise:
            raise serializers.ValidationError(
                {"nom": "Le nom contient des caractères non valides."}
            )
        if postnom and not postnom_normalise:
            raise serializers.ValidationError(
                {"postnom": "Le postnom contient des caractères non valides."}
            )
        if not attrs.get("mot_de_passe"):
            raise serializers.ValidationError(
                {"mot_de_passe": "Le mot de passe est obligatoire."}
            )

        # Le rôle envoyé par le client n'est jamais lu : seul le code
        # administrateur, comparé à ADMIN_CODE, peut créer un administrateur.
        role = Utilisateur.Role.MEMBRE
        if attrs.get("est_administrateur"):
            if not settings.ADMIN_CODE:
                raise serializers.ValidationError(
                    {
                        "code_administrateur": (
                            "Les inscriptions administrateur sont désactivées."
                        )
                    }
                )
            code_fourni = attrs.get("code_administrateur") or ""
            if not constant_time_compare(code_fourni, settings.ADMIN_CODE):
                raise serializers.ValidationError(
                    {"code_administrateur": "Code administrateur invalide."}
                )
            role = Utilisateur.Role.ADMIN

        base = f"{prenom_normalise}.{nom_normalise}"
        identifiant = base
        if Utilisateur.objects.filter(identifiant=base).exists():
            if not postnom_normalise:
                raise serializers.ValidationError(
                    {
                        "postnom": (
                            "Ce prénom et ce nom sont déjà utilisés. "
                            "Indiquez votre postnom pour obtenir un identifiant distinct."
                        ),
                        "code": "postnom_requis",
                    }
                )
            identifiant = f"{base}.{postnom_normalise}"
            if Utilisateur.objects.filter(identifiant=identifiant).exists():
                raise serializers.ValidationError(
                    {
                        "identifiant": (
                            "Un compte avec ce prénom, ce nom et ce postnom existe déjà. "
                            "Connectez-vous ou utilisez un autre postnom."
                        )
                    }
                )

        attrs["prenom"] = prenom
        attrs["nom"] = nom
        attrs["postnom"] = postnom
        attrs["identifiant"] = identifiant
        attrs["role_final"] = role
        return attrs

    def create(self, validated_data):
        try:
            with transaction.atomic():
                return Utilisateur.objects.create_user(
                    identifiant=validated_data["identifiant"],
                    prenom=validated_data["prenom"],
                    nom=validated_data["nom"],
                    postnom=validated_data["postnom"],
                    password=validated_data["mot_de_passe"],
                    role=validated_data["role_final"],
                )
        except IntegrityError:
            raise serializers.ValidationError(
                {
                    "identifiant": (
                        "Un compte avec ces informations existe déjà. "
                        "Connectez-vous ou utilisez un autre postnom."
                    )
                }
            )


class ConnexionSerializer(serializers.Serializer):
    prenom = serializers.CharField(max_length=100)
    nom = serializers.CharField(max_length=100)
    postnom = serializers.CharField(
        max_length=100, required=False, allow_blank=True, default=""
    )
    mot_de_passe = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        prenom = normaliser_composant(attrs["prenom"])
        nom = normaliser_composant(attrs["nom"])
        postnom = normaliser_composant(attrs.get("postnom") or "")

        if not prenom or not nom:
            raise serializers.ValidationError(
                {"detail": "Identifiants incorrects."}
            )

        base = f"{prenom}.{nom}"
        candidats = []
        if postnom:
            candidats.append(f"{base}.{postnom}")
        candidats.append(base)

        utilisateur = None
        for identifiant in candidats:
            candidat = authenticate(
                request=self.context.get("request"),
                username=identifiant,
                password=attrs["mot_de_passe"],
            )
            if candidat is not None:
                utilisateur = candidat
                break

        if utilisateur is None or not utilisateur.is_active:
            raise AuthenticationFailed("Identifiants incorrects.")

        donnees = jetons_pour(utilisateur)
        donnees["utilisateur"] = UtilisateurSerializer(utilisateur).data
        return donnees


class RafraichirSerializer(serializers.Serializer):
    refresh = serializers.CharField()

    def validate(self, attrs):
        try:
            jeton = RefreshToken(attrs["refresh"])
        except TokenError:
            raise InvalidToken("Jeton de rafraîchissement invalide ou expiré.")

        champ_identifiant = settings.SIMPLE_JWT["USER_ID_FIELD"]
        try:
            utilisateur = Utilisateur.objects.get(
                **{champ_identifiant: jeton.get("user_id")}
            )
        except Utilisateur.DoesNotExist:
            raise InvalidToken("Jeton de rafraîchissement invalide ou expiré.")

        if not utilisateur.is_active:
            raise InvalidToken("Ce compte est désactivé.")
        if jeton.get("ver") != utilisateur.session_version:
            raise InvalidToken("Session expirée. Veuillez vous reconnecter.")

        access = jeton.access_token
        access["ver"] = utilisateur.session_version
        return {"access": str(access)}


class ReinitialisationMotDePasseSerializer(serializers.Serializer):
    mot_de_passe = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_mot_de_passe(self, valeur):
        if not valeur:
            raise serializers.ValidationError("Le mot de passe est obligatoire.")
        return valeur
