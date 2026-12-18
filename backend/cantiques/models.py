import uuid
from pathlib import Path

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


def chemin_audio(instance, nom_fichier):
    """Nom de stockage opaque : jamais le nom fourni par le client."""
    extension = Path(nom_fichier).suffix.lower() or ".mp3"
    return f"cantiques/audio/{uuid.uuid4().hex}{extension}"


class Categorie(models.Model):
    """Catégorie proposée dans le recueil (ajoutée par un administrateur)."""

    nom = models.CharField("nom", max_length=100, unique=True)
    cree_le = models.DateTimeField("créée le", auto_now_add=True)

    class Meta:
        verbose_name = "catégorie"
        verbose_name_plural = "catégories"
        ordering = ["nom"]

    def __str__(self):
        return self.nom


class Cantique(models.Model):
    numero = models.PositiveIntegerField(
        "numéro", unique=True, validators=[MinValueValidator(1)]
    )
    titre = models.CharField("titre", max_length=200)
    auteur = models.CharField("auteur", max_length=150, blank=True, default="")
    paroles = models.JSONField("paroles", default=list)
    categorie = models.CharField("catégorie", max_length=100, blank=True, default="")
    langue = models.CharField("langue", max_length=100, blank=True, default="")
    audio = models.FileField(
        "audio", upload_to=chemin_audio, blank=True, null=True
    )
    publie_par = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="cantiques_publies",
        verbose_name="publié par",
    )
    cree_le = models.DateTimeField("créé le", auto_now_add=True)
    modifie_le = models.DateTimeField("modifié le", auto_now=True)

    class Meta:
        verbose_name = "cantique"
        verbose_name_plural = "cantiques"
        ordering = ["numero"]

    def __str__(self):
        return f"{self.numero} — {self.titre}"

    def save(self, *args, **kwargs):
        ancien_audio = None
        if self.pk:
            ancien_audio = (
                Cantique.objects.filter(pk=self.pk)
                .values_list("audio", flat=True)
                .first()
            )
        super().save(*args, **kwargs)
        nouveau_audio = self.audio.name if self.audio else None
        if ancien_audio and ancien_audio != nouveau_audio:
            self.audio.storage.delete(ancien_audio)

    def delete(self, *args, **kwargs):
        audio = self.audio
        resultat = super().delete(*args, **kwargs)
        if audio:
            audio.delete(save=False)
        return resultat
