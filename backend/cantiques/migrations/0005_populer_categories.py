from django.db import migrations


def peupler(apps, schema_editor):
    Categorie = apps.get_model("cantiques", "Categorie")
    Cantique = apps.get_model("cantiques", "Cantique")
    vues = set()
    for valeur in Cantique.objects.values_list("categorie", flat=True):
        nom = (valeur or "").strip()
        if not nom:
            continue
        cle = nom.casefold()
        if cle in vues:
            continue
        vues.add(cle)
        Categorie.objects.get_or_create(nom=nom)


class Migration(migrations.Migration):
    dependencies = [
        ("cantiques", "0004_categorie"),
    ]

    operations = [
        migrations.RunPython(peupler, migrations.RunPython.noop),
    ]
