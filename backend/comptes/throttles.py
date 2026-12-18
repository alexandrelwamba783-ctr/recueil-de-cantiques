from rest_framework.throttling import AnonRateThrottle


class ThrottleInscription(AnonRateThrottle):
    scope = "inscription"


class ThrottleConnexion(AnonRateThrottle):
    scope = "connexion"
