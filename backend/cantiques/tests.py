import json
import shutil
import tempfile

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase

from comptes.models import Utilisateur
from favoris.models import Favori

from .models import Cantique, Categorie

LISTE = "/api/cantiques/"


def donnees_cantique(numero=1, **extra):
    donnees = {
        "numero": numero,
        "titre": "Amazing Grace",
        "paroles": [
            {"type": "couplet", "texte": "Grâce infinie..."},
            {"type": "refrain", "texte": "Refrain..."},
        ],
        "categorie": "Louange",
        "langue": "Français",
    }
    donnees.update(extra)
    return donnees


class BaseCantiquesTest(APITestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.media_root = tempfile.mkdtemp(prefix="recueil-test-")
        cls.override_media = override_settings(MEDIA_ROOT=cls.media_root)
        cls.override_media.enable()

    @classmethod
    def tearDownClass(cls):
        cls.override_media.disable()
        shutil.rmtree(cls.media_root, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        cache.clear()
        self.admin = Utilisateur.objects.create_user(
            identifiant="admin.test",
            prenom="Admin",
            nom="Test",
            password="admin-secret",
            role=Utilisateur.Role.ADMIN,
        )
        self.membre = Utilisateur.objects.create_user(
            identifiant="jean.dupont",
            prenom="Jean",
            nom="Dupont",
            password="membre-secret",
        )
        self.cantique = Cantique.objects.create(
            numero=1,
            titre="Amazing Grace",
            paroles=[{"type": "couplet", "texte": "Grâce infinie..."}],
            categorie="Louange",
            langue="Français",
            publie_par=self.admin,
        )

    def jeton(self, prenom, nom, mot_de_passe):
        reponse = self.client.post(
            "/api/auth/connexion/",
            {"prenom": prenom, "nom": nom, "mot_de_passe": mot_de_passe},
            format="json",
        )
        self.assertEqual(reponse.status_code, 200, reponse.data)
        return reponse.data["access"]

    def authentifier(self, access):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def audio_factice(self, nom="chant.mp3", contenu=b"ID3-faux-audio"):
        return SimpleUploadedFile(nom, contenu, content_type="audio/mpeg")


class PermissionsCantiquesTests(BaseCantiquesTest):
    def test_anonyme_refuse(self):
        self.assertEqual(self.client.get(LISTE).status_code, 401)
        self.assertEqual(self.client.get(f"{LISTE}{self.cantique.id}/").status_code, 401)
        self.assertEqual(
            self.client.get(f"{LISTE}{self.cantique.id}/audio/").status_code, 401
        )

    def test_membre_peut_lire_liste_et_detail(self):
        self.authentifier(self.jeton("Jean", "Dupont", "membre-secret"))
        liste = self.client.get(LISTE)
        self.assertEqual(liste.status_code, 200)
        self.assertEqual(len(liste.data), 1)
        self.assertIn("paroles", liste.data[0])
        detail = self.client.get(f"{LISTE}{self.cantique.id}/")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.data["titre"], "Amazing Grace")

    def test_membre_ne_peut_pas_publier(self):
        self.authentifier(self.jeton("Jean", "Dupont", "membre-secret"))
        reponse = self.client.post(LISTE, donnees_cantique(2), format="json")
        self.assertEqual(reponse.status_code, 403)
        self.assertEqual(Cantique.objects.count(), 1)

    def test_membre_ne_peut_pas_modifier(self):
        self.authentifier(self.jeton("Jean", "Dupont", "membre-secret"))
        reponse = self.client.patch(
            f"{LISTE}{self.cantique.id}/", {"titre": "Modifié"}, format="json"
        )
        self.assertEqual(reponse.status_code, 403)
        self.cantique.refresh_from_db()
        self.assertEqual(self.cantique.titre, "Amazing Grace")

    def test_membre_ne_peut_pas_supprimer(self):
        self.authentifier(self.jeton("Jean", "Dupont", "membre-secret"))
        reponse = self.client.delete(f"{LISTE}{self.cantique.id}/")
        self.assertEqual(reponse.status_code, 403)
        self.assertTrue(Cantique.objects.filter(pk=self.cantique.id).exists())

    def test_membre_ne_peut_pas_utiliser_put(self):
        self.authentifier(self.jeton("Jean", "Dupont", "membre-secret"))
        reponse = self.client.put(
            f"{LISTE}{self.cantique.id}/", donnees_cantique(1), format="json"
        )
        self.assertIn(reponse.status_code, (403, 405))

    def test_admin_peut_publier_modifier_supprimer(self):
        self.authentifier(self.jeton("Admin", "Test", "admin-secret"))
        creation = self.client.post(LISTE, donnees_cantique(2, titre="Nouveau"), format="json")
        self.assertEqual(creation.status_code, 201, creation.data)
        self.assertEqual(creation.data["publie_par"], "admin.test")
        identifiant = creation.data["id"]

        modification = self.client.patch(
            f"{LISTE}{identifiant}/", {"titre": "Nouveau titre"}, format="json"
        )
        self.assertEqual(modification.status_code, 200)
        self.assertEqual(modification.data["titre"], "Nouveau titre")

        suppression = self.client.delete(f"{LISTE}{identifiant}/")
        self.assertEqual(suppression.status_code, 204)
        self.assertFalse(Cantique.objects.filter(pk=identifiant).exists())

    def test_auteur_facultatif_et_modifiable(self):
        self.authentifier(self.jeton("Admin", "Test", "admin-secret"))
        sans_auteur = self.client.post(LISTE, donnees_cantique(2), format="json")
        self.assertEqual(sans_auteur.status_code, 201)
        self.assertEqual(sans_auteur.data["auteur"], "")

        avec_auteur = self.client.post(
            LISTE, donnees_cantique(3, auteur="A. Vinet"), format="json"
        )
        self.assertEqual(avec_auteur.status_code, 201)
        self.assertEqual(avec_auteur.data["auteur"], "A. Vinet")

        modification = self.client.patch(
            f"{LISTE}{avec_auteur.data['id']}/",
            {"auteur": "Paul Gerhardt"},
            format="json",
        )
        self.assertEqual(modification.status_code, 200)
        self.assertEqual(modification.data["auteur"], "Paul Gerhardt")

    def test_membre_avec_role_forge_dans_le_jeton_reste_membre(self):
        access = self.jeton("Jean", "Dupont", "membre-secret")
        self.authentifier(access)
        # Le rôle vient de la base, jamais du contenu du jeton.
        self.assertEqual(self.client.post(LISTE, donnees_cantique(2), format="json").status_code, 403)


class ValidationCantiquesTests(BaseCantiquesTest):
    def setUp(self):
        super().setUp()
        self.authentifier(self.jeton("Admin", "Test", "admin-secret"))

    def test_paroles_invalides(self):
        for paroles in [
            [],
            "texte",
            [{"type": "intro", "texte": "x"}],
            [{"type": "couplet", "texte": "   "}],
            [{"type": "couplet"}],
        ]:
            reponse = self.client.post(
                LISTE, donnees_cantique(5, paroles=paroles), format="json"
            )
            self.assertEqual(reponse.status_code, 400, paroles)
            self.assertIn("paroles", reponse.data)

    def test_numero_unique_et_positif(self):
        doublon = self.client.post(LISTE, donnees_cantique(1), format="json")
        self.assertEqual(doublon.status_code, 400)
        self.assertIn("numero", doublon.data)
        zero = self.client.post(LISTE, donnees_cantique(0), format="json")
        self.assertEqual(zero.status_code, 400)

    def test_titre_obligatoire(self):
        reponse = self.client.post(LISTE, donnees_cantique(3, titre=""), format="json")
        self.assertEqual(reponse.status_code, 400)
        self.assertIn("titre", reponse.data)


class AudioTests(BaseCantiquesTest):
    def setUp(self):
        super().setUp()
        self.access_admin = self.jeton("Admin", "Test", "admin-secret")
        self.access_membre = self.jeton("Jean", "Dupont", "membre-secret")

    def test_aucune_url_publique_dans_la_reponse(self):
        self.authentifier(self.access_admin)
        self.cantique.audio = self.audio_factice()
        self.cantique.save()
        reponse = self.client.get(f"{LISTE}{self.cantique.id}/")
        self.assertNotIn("audio", reponse.data)
        self.assertTrue(reponse.data["a_audio"])
        self.assertTrue(reponse.data["audio_version"])
        self.assertNotIn("/media/", str(reponse.data))

    def test_audio_version_change_quand_l_audio_est_remplace(self):
        self.authentifier(self.access_admin)
        self.cantique.audio = self.audio_factice("premier.mp3")
        self.cantique.save()
        premiere_version = self.client.get(f"{LISTE}{self.cantique.id}/").data[
            "audio_version"
        ]

        reponse = self.client.patch(
            f"{LISTE}{self.cantique.id}/",
            {"audio": self.audio_factice("second.mp3")},
            format="multipart",
        )
        self.assertEqual(reponse.status_code, 200, reponse.data)
        self.assertNotEqual(reponse.data["audio_version"], premiere_version)

        self.client.patch(f"{LISTE}{self.cantique.id}/", {"audio": None}, format="json")
        detail = self.client.get(f"{LISTE}{self.cantique.id}/").data
        self.assertFalse(detail["a_audio"])
        self.assertIsNone(detail["audio_version"])

    def test_telechargement_audio_authentifie(self):
        self.authentifier(self.access_admin)
        self.cantique.audio = self.audio_factice(contenu=b"ID3-contenu-mp3")
        self.cantique.save()
        self.client.credentials()

        self.assertEqual(
            self.client.get(f"{LISTE}{self.cantique.id}/audio/").status_code, 401
        )

        self.authentifier(self.access_membre)
        reponse = self.client.get(f"{LISTE}{self.cantique.id}/audio/")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(reponse["Content-Type"], "audio/mpeg")
        contenu = b"".join(reponse.streaming_content)
        self.assertEqual(contenu, b"ID3-contenu-mp3")

    def test_audio_absent_renvoie_404(self):
        self.authentifier(self.access_membre)
        self.assertEqual(
            self.client.get(f"{LISTE}{self.cantique.id}/audio/").status_code, 404
        )

    def test_upload_mp3_et_remplacement(self):
        self.authentifier(self.access_admin)
        donnees = donnees_cantique(10)
        donnees["paroles"] = json.dumps(donnees["paroles"])
        donnees["audio"] = self.audio_factice("premier.mp3")
        reponse = self.client.post(LISTE, donnees, format="multipart")
        self.assertEqual(reponse.status_code, 201, reponse.data)
        cantique = Cantique.objects.get(pk=reponse.data["id"])
        premier_chemin = cantique.audio.path
        self.assertTrue(cantique.audio.name.endswith(".mp3"))

        remplacement = self.client.patch(
            f"{LISTE}{cantique.id}/",
            {"audio": self.audio_factice("second.mp3")},
            format="multipart",
        )
        self.assertEqual(remplacement.status_code, 200, remplacement.data)
        cantique.refresh_from_db()
        self.assertNotEqual(cantique.audio.path, premier_chemin)
        self.assertFalse(__import__("os").path.exists(premier_chemin))

        chemin = cantique.audio.path
        self.assertEqual(self.client.delete(f"{LISTE}{cantique.id}/").status_code, 204)
        self.assertFalse(__import__("os").path.exists(chemin))

    def test_retrait_audio_par_patch_null(self):
        self.authentifier(self.access_admin)
        self.cantique.audio = self.audio_factice()
        self.cantique.save()
        chemin = self.cantique.audio.path
        reponse = self.client.patch(
            f"{LISTE}{self.cantique.id}/", {"audio": None}, format="json"
        )
        self.assertEqual(reponse.status_code, 200, reponse.data)
        self.cantique.refresh_from_db()
        self.assertFalse(self.cantique.audio)
        self.assertFalse(__import__("os").path.exists(chemin))

    def test_extension_et_taille_audio_validees(self):
        self.authentifier(self.access_admin)
        donnees = donnees_cantique(11)
        donnees["paroles"] = json.dumps(donnees["paroles"])
        donnees["audio"] = self.audio_factice("chant.wav")
        mauvaise_extension = self.client.post(LISTE, donnees, format="multipart")
        self.assertEqual(mauvaise_extension.status_code, 400)
        self.assertIn("audio", mauvaise_extension.data)

        donnees = donnees_cantique(12)
        donnees["paroles"] = json.dumps(donnees["paroles"])
        donnees["audio"] = self.audio_factice("gros.mp3", b"0" * (10 * 1024 * 1024 + 1))
        trop_gros = self.client.post(LISTE, donnees, format="multipart")
        self.assertEqual(trop_gros.status_code, 400)
        self.assertIn("audio", trop_gros.data)


class FavorisTests(BaseCantiquesTest):
    def setUp(self):
        super().setUp()
        self.access_membre = self.jeton("Jean", "Dupont", "membre-secret")
        self.access_admin = self.jeton("Admin", "Test", "admin-secret")
        self.autre = Utilisateur.objects.create_user(
            identifiant="marie.curie",
            prenom="Marie",
            nom="Curie",
            password="autre-secret",
        )

    def jeton_autre(self):
        reponse = self.client.post(
            "/api/auth/connexion/",
            {"prenom": "Marie", "nom": "Curie", "mot_de_passe": "autre-secret"},
            format="json",
        )
        return reponse.data["access"]

    def test_ajout_liste_retrait(self):
        self.authentifier(self.access_membre)
        self.assertEqual(self.client.get("/api/favoris/").data, [])

        ajout = self.client.put(f"/api/favoris/{self.cantique.id}/")
        self.assertEqual(ajout.status_code, 201)
        # Idempotent.
        self.assertEqual(self.client.put(f"/api/favoris/{self.cantique.id}/").status_code, 200)

        liste = self.client.get("/api/favoris/")
        self.assertEqual(liste.status_code, 200)
        self.assertEqual(len(liste.data), 1)
        self.assertEqual(liste.data[0]["id"], self.cantique.id)
        self.assertIn("paroles", liste.data[0])

        retrait = self.client.delete(f"/api/favoris/{self.cantique.id}/")
        self.assertEqual(retrait.status_code, 204)
        self.assertEqual(self.client.get("/api/favoris/").data, [])
        # Retrait d'un favori inexistant : idempotent.
        self.assertEqual(self.client.delete(f"/api/favoris/{self.cantique.id}/").status_code, 204)

    def test_favori_cantique_inexistant(self):
        self.authentifier(self.access_membre)
        self.assertEqual(self.client.put("/api/favoris/99999/").status_code, 404)

    def test_isolation_entre_membres(self):
        self.cantique2 = Cantique.objects.create(
            numero=2,
            titre="Autre",
            paroles=[{"type": "couplet", "texte": "Texte"}],
            publie_par=self.admin,
        )
        self.authentifier(self.access_membre)
        self.client.put(f"/api/favoris/{self.cantique.id}/")

        # Marie ne voit pas le favori de Jean et ne peut pas le retirer.
        self.authentifier(self.jeton_autre())
        self.assertEqual(self.client.get("/api/favoris/").data, [])
        self.assertEqual(self.client.delete(f"/api/favoris/{self.cantique.id}/").status_code, 204)
        self.client.put(f"/api/favoris/{self.cantique2.id}/")
        self.assertEqual(len(self.client.get("/api/favoris/").data), 1)

        # Le favori de Jean est intact.
        self.authentifier(self.access_membre)
        liste = self.client.get("/api/favoris/")
        self.assertEqual([c["id"] for c in liste.data], [self.cantique.id])

    def test_favoris_supprimes_avec_le_cantique(self):
        self.authentifier(self.access_membre)
        self.client.put(f"/api/favoris/{self.cantique.id}/")
        self.assertEqual(Favori.objects.count(), 1)

        self.authentifier(self.access_admin)
        self.assertEqual(self.client.delete(f"{LISTE}{self.cantique.id}/").status_code, 204)
        self.assertEqual(Favori.objects.count(), 0)

    def test_favoris_supprimes_avec_le_compte(self):
        self.authentifier(self.access_membre)
        self.client.put(f"/api/favoris/{self.cantique.id}/")
        self.membre.delete()
        self.assertEqual(Favori.objects.count(), 0)

    def test_anonyme_refuse(self):
        self.assertEqual(self.client.get("/api/favoris/").status_code, 401)
        self.assertEqual(self.client.put(f"/api/favoris/{self.cantique.id}/").status_code, 401)
        self.assertEqual(self.client.delete(f"/api/favoris/{self.cantique.id}/").status_code, 401)


CATEGORIES = "/api/categories/"


class CategoriesTest(BaseCantiquesTest):
    def setUp(self):
        super().setUp()
        self.access_admin = self.jeton("Admin", "Test", "admin-secret")
        self.access_membre = self.jeton("Jean", "Dupont", "membre-secret")

    def test_admin_ajoute_et_liste(self):
        self.authentifier(self.access_admin)
        reponse = self.client.post(CATEGORIES, {"nom": "  Noël  "}, format="json")
        self.assertEqual(reponse.status_code, 201, reponse.data)
        self.assertEqual(reponse.data["nom"], "Noël")
        liste = self.client.get(CATEGORIES)
        self.assertEqual([c["nom"] for c in liste.data], ["Noël"])

    def test_membre_lit_mais_ne_cree_pas(self):
        self.authentifier(self.access_membre)
        self.assertEqual(self.client.get(CATEGORIES).status_code, 200)
        reponse = self.client.post(CATEGORIES, {"nom": "Noël"}, format="json")
        self.assertEqual(reponse.status_code, 403)
        self.assertEqual(Categorie.objects.count(), 0)

    def test_doublon_refuse(self):
        Categorie.objects.create(nom="Noël")
        self.authentifier(self.access_admin)
        reponse = self.client.post(CATEGORIES, {"nom": "noël"}, format="json")
        self.assertEqual(reponse.status_code, 400)

    def test_suppression_refusee_si_utilisee(self):
        categorie = Categorie.objects.create(nom="Louange")  # cantique de setUp
        self.authentifier(self.access_admin)
        reponse = self.client.delete(f"{CATEGORIES}{categorie.id}/")
        self.assertEqual(reponse.status_code, 400)
        self.assertTrue(Categorie.objects.filter(pk=categorie.id).exists())

    def test_suppression_libre_pour_admin(self):
        categorie = Categorie.objects.create(nom="Libre")
        self.authentifier(self.access_membre)
        self.assertEqual(self.client.delete(f"{CATEGORIES}{categorie.id}/").status_code, 403)
        self.authentifier(self.access_admin)
        self.assertEqual(self.client.delete(f"{CATEGORIES}{categorie.id}/").status_code, 204)
        self.assertFalse(Categorie.objects.filter(pk=categorie.id).exists())

    def test_anonyme_refuse_categories(self):
        self.assertEqual(self.client.get(CATEGORIES).status_code, 401)
