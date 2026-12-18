from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.db import models


class GestionnaireUtilisateur(BaseUserManager):
    """Gestionnaire du modèle utilisateur personnalisé."""

    use_in_migrations = True

    def _creer_utilisateur(self, identifiant, prenom, nom, password=None, **extra_fields):
        if not identifiant:
            raise ValueError("L'identifiant est obligatoire.")
        if not prenom:
            raise ValueError("Le prénom est obligatoire.")
        if not nom:
            raise ValueError("Le nom est obligatoire.")
        utilisateur = self.model(
            identifiant=identifiant,
            prenom=prenom,
            nom=nom,
            **extra_fields,
        )
        utilisateur.set_password(password)
        utilisateur.save(using=self._db)
        return utilisateur

    def create_user(self, identifiant, prenom, nom, password=None, **extra_fields):
        extra_fields.setdefault("role", Utilisateur.Role.MEMBRE)
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._creer_utilisateur(identifiant, prenom, nom, password, **extra_fields)

    def create_superuser(self, identifiant, prenom, nom, password=None, **extra_fields):
        extra_fields.setdefault("role", Utilisateur.Role.ADMIN)
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)
        if extra_fields.get("is_staff") is not True:
            raise ValueError("Un superutilisateur doit avoir is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Un superutilisateur doit avoir is_superuser=True.")
        return self._creer_utilisateur(identifiant, prenom, nom, password, **extra_fields)


class Utilisateur(AbstractBaseUser, PermissionsMixin):
    """Compte d'un membre ou d'un administrateur du recueil."""

    class Role(models.TextChoices):
        MEMBRE = "membre", "Membre"
        ADMIN = "admin", "Administrateur"

    identifiant = models.CharField("identifiant", max_length=150, unique=True)
    prenom = models.CharField("prénom", max_length=100)
    nom = models.CharField("nom", max_length=100)
    postnom = models.CharField("postnom", max_length=100, blank=True, default="")
    role = models.CharField(
        "rôle",
        max_length=10,
        choices=Role.choices,
        default=Role.MEMBRE,
    )
    # Incrémenté à chaque réinitialisation de mot de passe : les jetons qui
    # portent une ancienne version sont rejetés.
    session_version = models.PositiveIntegerField(default=0, editable=False)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_inscription = models.DateTimeField(auto_now_add=True)

    objects = GestionnaireUtilisateur()

    USERNAME_FIELD = "identifiant"
    REQUIRED_FIELDS = ["prenom", "nom"]

    class Meta:
        verbose_name = "utilisateur"
        verbose_name_plural = "utilisateurs"
        ordering = ["prenom", "nom", "postnom"]

    def __str__(self):
        return f"{self.prenom} {self.nom}" + (f" {self.postnom}" if self.postnom else "")

    def get_full_name(self):
        return " ".join(
            element for element in [self.prenom, self.nom, self.postnom] if element
        )

    def get_short_name(self):
        return self.prenom

    @property
    def nom_complet(self):
        return self.get_full_name()

    @property
    def est_admin(self):
        return self.role == self.Role.ADMIN

    def invalider_sessions(self, *, enregistrer=True):
        """Invalide tous les jetons déjà émis pour ce compte."""
        self.session_version += 1
        if enregistrer:
            self.save(update_fields=["session_version"])
