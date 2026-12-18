from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed


class AuthentificationJWT(JWTAuthentication):
    """Vérifie en plus la version de session du compte.

    La réinitialisation d'un mot de passe incrémente ``session_version`` :
    les anciens jetons d'accès et de rafraîchissement deviennent invalides.
    """

    def get_user(self, validated_token):
        utilisateur = super().get_user(validated_token)
        if validated_token.get("ver") != utilisateur.session_version:
            raise AuthenticationFailed(
                "Session expirée. Veuillez vous reconnecter."
            )
        return utilisateur
