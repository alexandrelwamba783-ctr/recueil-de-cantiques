from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase

from .models import Utilisateur

INSCRIPTION = "/api/auth/inscription/"
CONNEXION = "/api/auth/connexion/"
RAFRAICHIR = "/api/auth/rafraichir/"
MOI = "/api/auth/moi/"


class BaseComptesTest(APITestCase):
    def setUp(self):
        cache.clear()

    def inscrire(self, prenom, nom, mot_de_passe="secret", postnom="", **extra):
        donnees = {
            "prenom": prenom,
            "nom": nom,
            "mot_de_passe": mot_de_passe,
            "postnom": postnom,
            **extra,
        }
        return self.client.post(INSCRIPTION, donnees, format="json")

    def connecter(self, prenom, nom, mot_de_passe="secret", postnom=""):
        return self.client.post(
            CONNEXION,
            {
                "prenom": prenom,
                "nom": nom,
                "mot_de_passe": mot_de_passe,
                "postnom": postnom,
            },
            format="json",
        )

    def creer_admin(self, identifiant="admin.test", mot_de_passe="admin-secret"):
        return Utilisateur.objects.create_user(
            identifiant=identifiant,
            prenom="Admin",
            nom="Test",
            password=mot_de_passe,
            role=Utilisateur.Role.ADMIN,
        )

    def authentifier(self, access):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")


class InscriptionTests(BaseComptesTest):
    @override_settings(ADMIN_CODE="")
    def test_identifiant_normalise_sans_accents_ni_espaces(self):
        reponse = self.inscrire("Élise", "N'Guessan", mot_de_passe="abc")
        self.assertEqual(reponse.status_code, 201)
        self.assertEqual(reponse.data["utilisateur"]["identifiant"], "elise.nguessan")
        self.assertEqual(reponse.data["utilisateur"]["role"], "membre")
        self.assertIn("access", reponse.data)
        self.assertIn("refresh", reponse.data)

    def test_deux_homonymes_grace_au_postnom(self):
        premier = self.inscrire("Jean", "Dupont", mot_de_passe="un")
        self.assertEqual(premier.status_code, 201)
        self.assertEqual(premier.data["utilisateur"]["identifiant"], "jean.dupont")

        # Sans postnom : refus clair demandant le postnom, aucun compte créé.
        collision = self.inscrire("Jean", "Dupont", mot_de_passe="deux")
        self.assertEqual(collision.status_code, 400)
        self.assertIn("postnom", collision.data)
        self.assertEqual(Utilisateur.objects.count(), 1)

        second = self.inscrire("Jean", "Dupont", mot_de_passe="deux", postnom="Mukendi")
        self.assertEqual(second.status_code, 201)
        self.assertEqual(
            second.data["utilisateur"]["identifiant"], "jean.dupont.mukendi"
        )
        self.assertEqual(second.data["utilisateur"]["postnom"], "Mukendi")

        troisieme = self.inscrire("Jean", "Dupont", mot_de_passe="trois", postnom="Mukendi")
        self.assertEqual(troisieme.status_code, 400)
        self.assertIn("identifiant", troisieme.data)
        self.assertEqual(Utilisateur.objects.count(), 2)

    @override_settings(ADMIN_CODE="code-tres-secret")
    def test_mauvais_code_administrateur_refuse_sans_creer_de_compte(self):
        reponse = self.inscrire(
            "Paul",
            "Admin",
            est_administrateur=True,
            code_administrateur="mauvais",
        )
        self.assertEqual(reponse.status_code, 400)
        self.assertIn("code_administrateur", reponse.data)
        self.assertEqual(Utilisateur.objects.count(), 0)

    @override_settings(ADMIN_CODE="")
    def test_inscription_admin_impossible_si_code_vide(self):
        reponse = self.inscrire(
            "Paul", "Admin", est_administrateur=True, code_administrateur=""
        )
        self.assertEqual(reponse.status_code, 400)
        self.assertEqual(Utilisateur.objects.count(), 0)

    @override_settings(ADMIN_CODE="code-tres-secret")
    def test_bon_code_administrateur_cree_un_admin(self):
        reponse = self.inscrire(
            "Paul",
            "Admin",
            est_administrateur=True,
            code_administrateur="code-tres-secret",
        )
        self.assertEqual(reponse.status_code, 201)
        self.assertEqual(reponse.data["utilisateur"]["role"], "admin")

    @override_settings(ADMIN_CODE="")
    def test_role_envoye_par_le_client_est_ignore(self):
        reponse = self.inscrire("Paul", "Faux", role="admin")
        self.assertEqual(reponse.status_code, 201)
        self.assertEqual(reponse.data["utilisateur"]["role"], "membre")
        utilisateur = Utilisateur.objects.get(identifiant="paul.faux")
        self.assertEqual(utilisateur.role, Utilisateur.Role.MEMBRE)

    def test_throttling_inscription(self):
        for index in range(10):
            self.inscrire("Paul", f"Test{index}", mot_de_passe="x")
        reponse = self.inscrire("Paul", "TestFinal", mot_de_passe="x")
        self.assertEqual(reponse.status_code, 429)

    @override_settings(ADMIN_CODE="")
    def test_champs_obligatoires(self):
        reponse = self.client.post(
            INSCRIPTION, {"prenom": "Paul", "nom": "", "mot_de_passe": "x"}, format="json"
        )
        self.assertEqual(reponse.status_code, 400)
        self.assertIn("nom", reponse.data)


class ConnexionTests(BaseComptesTest):
    def setUp(self):
        super().setUp()
        self.inscrire("Jean", "Dupont", mot_de_passe="mdp-un")
        self.inscrire("Jean", "Dupont", mot_de_passe="mdp-deux", postnom="Mukendi")

    def test_connexion_avec_postnom(self):
        reponse = self.connecter("Jean", "Dupont", "mdp-deux", postnom="Mukendi")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(
            reponse.data["utilisateur"]["identifiant"], "jean.dupont.mukendi"
        )

    def test_connexion_postnom_inconnu_bascule_sur_prenom_nom(self):
        reponse = self.connecter("Jean", "Dupont", "mdp-un", postnom="Inconnu")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(reponse.data["utilisateur"]["identifiant"], "jean.dupont")

    def test_connexion_sans_postnom(self):
        reponse = self.connecter("jean", "DUPONT", "mdp-un")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(reponse.data["utilisateur"]["identifiant"], "jean.dupont")

    def test_echec_generique(self):
        mauvais_mdp = self.connecter("Jean", "Dupont", "mauvais")
        inconnu = self.connecter("Personne", "Inconnue", "mauvais")
        self.assertEqual(mauvais_mdp.status_code, 401)
        self.assertEqual(inconnu.status_code, 401)
        self.assertEqual(mauvais_mdp.data["detail"], "Identifiants incorrects.")
        self.assertEqual(inconnu.data["detail"], "Identifiants incorrects.")

    def test_rafraichissement_et_profil(self):
        reponse = self.connecter("Jean", "Dupont", "mdp-un")
        access = reponse.data["access"]
        refresh = reponse.data["refresh"]

        self.authentifier(access)
        profil = self.client.get(MOI)
        self.assertEqual(profil.status_code, 200)
        self.assertEqual(profil.data["identifiant"], "jean.dupont")

        self.client.credentials()
        rafraichi = self.client.post(RAFRAICHIR, {"refresh": refresh}, format="json")
        self.assertEqual(rafraichi.status_code, 200)
        self.assertIn("access", rafraichi.data)
        self.authentifier(rafraichi.data["access"])
        self.assertEqual(self.client.get(MOI).status_code, 200)

    def test_rafraichissement_invalide(self):
        reponse = self.client.post(RAFRAICHIR, {"refresh": "nimporte-quoi"}, format="json")
        self.assertEqual(reponse.status_code, 401)

    def test_moi_sans_jeton(self):
        self.assertEqual(self.client.get(MOI).status_code, 401)

    def test_throttling_connexion(self):
        for _ in range(20):
            self.connecter("Jean", "Dupont", "mauvais")
        reponse = self.connecter("Jean", "Dupont", "mauvais")
        self.assertEqual(reponse.status_code, 429)


class MembresEtReinitialisationTests(BaseComptesTest):
    def setUp(self):
        super().setUp()
        self.admin = self.creer_admin()
        self.membre = Utilisateur.objects.create_user(
            identifiant="jean.dupont",
            prenom="Jean",
            nom="Dupont",
            password="ancien-mdp",
        )
        self.autre_admin = self.creer_admin("autre.admin")

    def jeton(self, prenom, nom, mot_de_passe, postnom=""):
        reponse = self.connecter(prenom, nom, mot_de_passe, postnom)
        self.assertEqual(reponse.status_code, 200, reponse.data)
        return reponse.data

    def test_membre_ne_voit_pas_la_liste_des_membres(self):
        jetons = self.jeton("Jean", "Dupont", "ancien-mdp")
        self.authentifier(jetons["access"])
        self.assertEqual(self.client.get("/api/membres/").status_code, 403)

    def test_admin_liste_uniquement_les_membres(self):
        jetons = self.jeton("Admin", "Test", "admin-secret")
        self.authentifier(jetons["access"])
        reponse = self.client.get("/api/membres/")
        self.assertEqual(reponse.status_code, 200)
        identifiants = [u["identifiant"] for u in reponse.data]
        self.assertEqual(identifiants, ["jean.dupont"])

    def test_membre_ne_peut_pas_reinitialiser(self):
        jetons = self.jeton("Jean", "Dupont", "ancien-mdp")
        self.authentifier(jetons["access"])
        reponse = self.client.post(
            f"/api/membres/{self.membre.id}/mot-de-passe/",
            {"mot_de_passe": "nouveau"},
            format="json",
        )
        self.assertEqual(reponse.status_code, 403)

    def test_reinitialisation_invalide_les_anciennes_sessions(self):
        jetons_membre = self.jeton("Jean", "Dupont", "ancien-mdp")
        jetons_admin = self.jeton("Admin", "Test", "admin-secret")

        self.authentifier(jetons_admin["access"])
        reponse = self.client.post(
            f"/api/membres/{self.membre.id}/mot-de-passe/",
            {"mot_de_passe": "nouveau-mdp"},
            format="json",
        )
        self.assertEqual(reponse.status_code, 200)

        # Ancien jeton d'accès refusé.
        self.authentifier(jetons_membre["access"])
        self.assertEqual(self.client.get(MOI).status_code, 401)

        # Ancien jeton de rafraîchissement refusé.
        self.client.credentials()
        ancien_refresh = self.client.post(
            RAFRAICHIR, {"refresh": jetons_membre["refresh"]}, format="json"
        )
        self.assertEqual(ancien_refresh.status_code, 401)

        # Ancien mot de passe refusé, nouveau accepté.
        self.assertEqual(self.connecter("Jean", "Dupont", "ancien-mdp").status_code, 401)
        nouveaux = self.jeton("Jean", "Dupont", "nouveau-mdp")
        self.authentifier(nouveaux["access"])
        self.assertEqual(self.client.get(MOI).status_code, 200)

    def test_reinitialisation_d_un_administrateur_interdite(self):
        jetons_admin = self.jeton("Admin", "Test", "admin-secret")
        self.authentifier(jetons_admin["access"])
        reponse = self.client.post(
            f"/api/membres/{self.autre_admin.id}/mot-de-passe/",
            {"mot_de_passe": "pirate"},
            format="json",
        )
        self.assertEqual(reponse.status_code, 403)
        self.autre_admin.refresh_from_db()
        self.assertTrue(self.autre_admin.check_password("admin-secret"))

    def test_mot_de_passe_vide_refuse(self):
        jetons_admin = self.jeton("Admin", "Test", "admin-secret")
        self.authentifier(jetons_admin["access"])
        reponse = self.client.post(
            f"/api/membres/{self.membre.id}/mot-de-passe/",
            {"mot_de_passe": ""},
            format="json",
        )
        self.assertEqual(reponse.status_code, 400)
