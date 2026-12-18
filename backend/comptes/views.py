from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import AuthenticationFailed, PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken

from .models import Utilisateur
from .permissions import EstAdministrateur
from .serializers import (
    ConnexionSerializer,
    InscriptionSerializer,
    RafraichirSerializer,
    ReinitialisationMotDePasseSerializer,
    UtilisateurSerializer,
    jetons_pour,
)
from .throttles import ThrottleConnexion, ThrottleInscription


class InscriptionVue(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ThrottleInscription]

    def post(self, request):
        serializer = InscriptionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        utilisateur = serializer.save()
        donnees = jetons_pour(utilisateur)
        donnees["utilisateur"] = UtilisateurSerializer(utilisateur).data
        return Response(donnees, status=status.HTTP_201_CREATED)


class ConnexionVue(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ThrottleConnexion]

    def post(self, request):
        serializer = ConnexionSerializer(
            data=request.data, context={"request": request}
        )
        try:
            serializer.is_valid(raise_exception=True)
        except AuthenticationFailed:
            return Response(
                {"detail": "Identifiants incorrects."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class RafraichirVue(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RafraichirSerializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except (InvalidToken, AuthenticationFailed):
            return Response(
                {"detail": "Jeton de rafraîchissement invalide ou expiré."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class MoiVue(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UtilisateurSerializer

    def get_object(self):
        return self.request.user


class ListeMembresVue(generics.ListAPIView):
    permission_classes = [EstAdministrateur]
    serializer_class = UtilisateurSerializer
    queryset = Utilisateur.objects.filter(role=Utilisateur.Role.MEMBRE)


class ReinitialisationMotDePasseVue(APIView):
    permission_classes = [EstAdministrateur]

    def post(self, request, pk):
        utilisateur = get_object_or_404(Utilisateur, pk=pk)
        if utilisateur.role != Utilisateur.Role.MEMBRE or utilisateur.is_superuser:
            raise PermissionDenied(
                "Seul le mot de passe d'un membre peut être réinitialisé."
            )
        serializer = ReinitialisationMotDePasseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        utilisateur.set_password(serializer.validated_data["mot_de_passe"])
        utilisateur.session_version += 1
        utilisateur.save(update_fields=["password", "session_version"])
        return Response(
            {"detail": "Mot de passe réinitialisé. Les anciennes sessions sont fermées."},
            status=status.HTTP_200_OK,
        )
