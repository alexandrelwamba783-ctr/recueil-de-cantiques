from django.conf import settings
from django.db import models


class Favori(models.Model):
    utilisateur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="favoris",
    )
    cantique = models.ForeignKey(
        "cantiques.Cantique",
        on_delete=models.CASCADE,
        related_name="favoris",
    )
    cree_le = models.DateTimeField("créé le", auto_now_add=True)

    class Meta:
        verbose_name = "favori"
        verbose_name_plural = "favoris"
        constraints = [
            models.UniqueConstraint(
                fields=["utilisateur", "cantique"],
                name="favori_utilisateur_cantique_unique",
            )
        ]

    def __str__(self):
        return f"{self.utilisateur} ♥ {self.cantique}"
