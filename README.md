# Recueil de cantiques

Application web progressive (PWA) **CHANTS DE L'ÉVANGILE** pour une église ou
une chorale : consulter, rechercher, lire et écouter les cantiques, gérer ses
favoris, et pour l'administrateur publier, modifier, supprimer les cantiques et
réinitialiser les mots de passe.

- `backend/` : Python, Django 5.2 LTS, Django REST Framework, SimpleJWT
  (SQLite en développement, PostgreSQL en production).
- `frontend/` : React, TypeScript, Vite, React Router, Dexie (IndexedDB),
  et PWA installable (`vite-plugin-pwa`, manifeste + service worker).

Le confort de lecture et l'interface s'inspirent de la démo *E.T.E.E Cantiques* :
auteur du cantique, recherche par auteur, catégories comptées, thème sombre,
taille des paroles réglable, copie d'un cantique et notifications discrètes.

## État d'avancement

| Étape | Contenu | Statut |
| --- | --- | --- |
| 1 | Backend : modèles, API, permissions, tests | ✅ terminé |
| 2 | Frontend : inscription, connexion, liste, recherche, lecture | ✅ terminé |
| 3 | Favoris et écrans de gestion | ✅ terminé |
| 4 | PWA et mode hors connexion | ✅ terminé |
| 5 | Vérification finale et README complet | ✅ terminé |

## 1. Backend — installation et lancement

Prérequis : Python 3.12 (ou 3.10+).

```powershell
cd "RECUEIL ETEE"
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# Configuration locale (le fichier .env n'est jamais commité)
Copy-Item .env.example .env
# Éditez .env : renseignez SECRET_KEY et, si besoin, ADMIN_CODE

cd backend
..\.venv\Scripts\python.exe manage.py migrate
..\.venv\Scripts\python.exe manage.py runserver
```

L'API est disponible sur `http://127.0.0.1:8000/api/`.

### Variables d'environnement (`.env` à la racine)

| Variable | Rôle |
| --- | --- |
| `DEBUG` | `True` en développement, `False` en production. |
| `SECRET_KEY` | Clé secrète Django (obligatoire en production). |
| `ALLOWED_HOSTS` | Hôtes autorisés, séparés par des virgules. |
| `CSRF_TRUSTED_ORIGINS` | Origines HTTPS de confiance en production. |
| `ADMIN_CODE` | Code demandé à l'inscription administrateur. **Vide = aucune inscription administrateur possible.** |
| `DB_ENGINE`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | Passer `DB_ENGINE=postgresql` pour utiliser PostgreSQL ; sinon SQLite (`backend/db.sqlite3`). |

### Compte administrateur

- Un administrateur crée son compte lui-même depuis l'inscription en cochant
  « Je suis administrateur » et en saisissant le `ADMIN_CODE` du serveur.
- En cas d'oubli, le développeur dépanne avec :

```powershell
..\.venv\Scripts\python.exe manage.py changepassword <identifiant>
```

- L'interface `/admin/` de Django est réservée au développeur.

## Lancer les tests

```powershell
cd backend
..\.venv\Scripts\python.exe manage.py test --settings=config.settings_test
```

`config.settings_test` reprend les réglages normaux avec un hachage de mot de
passe rapide, réservé aux tests.

## API

Toutes les routes sont préfixées par `/api/`. Sauf mention contraire, un jeton
`Authorization: Bearer <access>` est requis.

| Méthode et route | Accès | Effet |
| --- | --- | --- |
| `POST /api/auth/inscription/` | Public | Crée le compte et renvoie les jetons |
| `POST /api/auth/connexion/` | Public | Renvoie les jetons |
| `POST /api/auth/rafraichir/` | Public | Renouvelle le jeton d'accès |
| `GET /api/auth/moi/` | Connecté | Profil et rôle |
| `GET /api/cantiques/` | Connecté | Liste complète avec paroles |
| `GET /api/cantiques/{id}/` | Connecté | Un cantique |
| `POST /api/cantiques/` | Admin | Publie |
| `PATCH /api/cantiques/{id}/` | Admin | Modifie |
| `DELETE /api/cantiques/{id}/` | Admin | Supprime |
| `GET /api/cantiques/{id}/audio/` | Connecté | Envoie le MP3 |
| `GET /api/favoris/` | Connecté | Mes favoris (cantiques avec paroles) |
| `PUT /api/favoris/{cantique_id}/` | Connecté | Ajoute un favori |
| `DELETE /api/favoris/{cantique_id}/` | Connecté | Retire un favori |
| `GET /api/membres/` | Admin | Liste des membres |
| `POST /api/membres/{id}/mot-de-passe/` | Admin | Fixe un nouveau mot de passe |

### Détails utiles

- **Inscription** : `prenom`, `nom`, `mot_de_passe`, `postnom` (facultatif),
  `est_administrateur` (booléen), `code_administrateur`. L'identifiant est
  `prenom.nom` en minuscules sans accents ni espaces ; en cas de doublon, le
  postnom est demandé et l'identifiant devient `prenom.nom.postnom`. Si les
  deux existent, l'inscription est refusée.
- **Connexion** : `prenom`, `nom`, `mot_de_passe`, `postnom` (facultatif). Si le
  postnom est fourni, `prenom.nom.postnom` est essayé d'abord, puis
  `prenom.nom`. Échec générique : « Identifiants incorrects. ».
- **Cantique** : `numero`, `titre`, `auteur` (facultatif), `paroles` (liste de
  blocs `couplet`/`refrain`), `categorie`, `langue`, `audio` (MP3 facultatif) et
  en lecture seule `publie_par`, `cree_le`, `modifie_le`, `a_audio`,
  `audio_version`.
- **Jetons** : accès 15 minutes, rafraîchissement 30 jours. La réinitialisation
  d'un mot de passe invalide immédiatement les anciens jetons.
- **Cantiques** : `numero` (entier positif unique), `titre`, `paroles`
  (`[{"type": "couplet"|"refrain", "texte": "…"}]`), `categorie`, `langue`,
  `audio` (MP3 facultatif, 10 Mo maximum, envoyé en `multipart/form-data` avec
  `paroles` encodé en JSON). La réponse expose `a_audio` (booléen) mais jamais
  d'URL d'audio.
- **Throttling** : inscription 10/heure par IP, connexion 20/minute par IP.

## 2. Frontend — installation et lancement

Prérequis : Node.js 20 ou plus récent.

```powershell
cd "RECUEIL ETEE\frontend"
npm install
npm run dev
```

Ouvrez `http://localhost:5173`. Le serveur Vite relaie `/api` vers Django
(`http://127.0.0.1:8000`) : lancez donc Django en parallèle dans un autre
terminal.

```powershell
# Terminal 1 — backend
cd backend
..\.venv\Scripts\python.exe manage.py runserver

# Terminal 2 — frontend
cd frontend
npm run dev
```

Autres commandes :

```powershell
npm run build    # vérification TypeScript + build de production dans dist/
npm run lint     # analyse statique (oxlint)
npm run preview  # sert le build de production
```

### Écrans disponibles

La navigation principale compte **trois entrées** : **Accueil**, **Recherche**
et **Recueil** — barre basse flottante sur mobile, pastilles dans l'en-tête sur
ordinateur. Le **Profil** (avatar avec initiales) vit dans la barre d'état,
à côté du bouton de thème. L'en-tête et les écrans d'accueil/connexion
affichent le logo E.T.E.E (`frontend/public/logo-ete.png`).

| Route | Contenu |
| --- | --- |
| `/inscription` | Création de compte, case et champ « Code administrateur » |
| `/connexion` | Connexion par prénom, nom, postnom facultatif, mot de passe |
| `/` | Accueil : salutation, raccourci de recherche, compteurs (cantiques, favoris, catégories), catégories, cantique du jour |
| `/recherche` | Recherche locale (numéro, titre, auteur, paroles), filtre par catégorie comptée |
| `/recueil` | Tous les cantiques classés par numéro, filtre par catégorie comptée (paramètre `categorie`) |
| `/cantiques/:id` | Auteur, paroles (refrains mis en évidence), taille du texte réglable, copie, favori, lecteur audio, téléchargement hors connexion |
| `/favoris` | Mes favoris (modifiables hors connexion) |
| `/compte` | Profil : nom, identifiant, rôle, date d'inscription, accès favoris et cantiques, préférences (thème, taille des paroles), raccourcis gestion (admin) et déconnexion |
| `/gestion/cantiques/nouveau` | Publier un cantique, avec auteur facultatif (admin) |
| `/gestion/cantiques/:id/modifier` | Modifier ou supprimer un cantique (admin) |
| `/gestion/membres` | Liste des membres, réinitialisation de mot de passe (admin) |

Les routes `/gestion/*` ne sont pas affichées pour un membre et renvoient un
message « Accès réservé aux administrateurs » s'il essaie d'y accéder
directement ; l'API refuse également toute écriture de sa part.

### Fonctionnement de la copie locale (déjà en place)

- Les cantiques reçus du serveur sont enregistrés dans IndexedDB (Dexie) avec
  leurs paroles ; à chaque ouverture avec Internet, la copie locale est
  remplacée par la liste complète du serveur.
- La recherche et le filtre par catégorie travaillent sur cette copie locale :
  numéro, titre et mots des paroles, sans tenir compte des majuscules ni des
  accents.
- L'audio est récupéré avec le jeton d'accès puis lu depuis un Blob. Le bouton
  « Télécharger » conserve le fichier dans IndexedDB ; il est effacé à la
  synchronisation suivante si le cantique est supprimé ou si l'audio a été
  remplacé (champ `audio_version` de l'API).
- Les favoris sont enregistrés dans IndexedDB. Une modification faite hors
  connexion est placée dans une file d'attente locale puis envoyée au serveur
  au retour du réseau, avant de réaligner la copie locale sur `GET /api/favoris/`.
  La suppression d'un cantique retire aussi son favori local.
- La déconnexion efface les jetons et les favoris locaux.

### Confort de lecture et thème

- **Thème sombre** : bouton lune/soleil dans l'en-tête et interrupteur dans la
  page Profil ; le choix est mémorisé sur l'appareil, sinon le thème du système
  est suivi (la barre d'état du navigateur/Android reprend la couleur du thème).
- **Taille des paroles** : boutons `A−` / `A+` sur la page d'un cantique et
  sélecteur dans la page Profil (petit, moyen, grand, très grand), mémorisée sur
  l'appareil.
- **Copier** : bouton sur la page d'un cantique pour copier numéro, titre,
  auteur et paroles.
- **Auteur** : affiché sur les cartes et la fiche s'il est renseigné, inclus
  dans la recherche, modifiable dans le formulaire de gestion.
- **Notifications** : un message discret confirme favori, copie, publication,
  enregistrement ou suppression (avec un ton informatif en cas d'échec).
- **Catégories comptées** : chaque puce de filtre indique le nombre de
  cantiques qu'elle contient.

### Scénario de test manuel

1. Créez un compte membre depuis `/inscription` (ou un compte administrateur
   avec le `ADMIN_CODE` du `.env`).
2. Connectez-vous, vérifiez la liste, cherchez par exemple `roi` ou `ou est`
   (sans accent), filtrez par catégorie.
3. Ouvrez un cantique : paroles lisibles, refrain encadré et surligné.
4. Pour un cantique avec audio, écoutez-le puis appuyez sur « Télécharger » :
   le statut « Disponible hors connexion » apparaît.
5. Coupez le réseau (mode avion) : la liste, la recherche et les paroles
   restent consultables ; l'audio téléchargé reste lisible, l'audio non
   téléchargé affiche un message clair.
6. Déconnectez-vous depuis `/compte` (section « Session ») : retour à la
   connexion, jetons effacés.

### Scénario de test manuel — favoris et gestion

1. Connectez-vous en **administrateur** (`ADMIN_CODE` du `.env`).
2. Sur un cantique, appuyez sur le cœur : il apparaît dans « Favoris ».
3. Passez hors connexion (mode avion ou outils du navigateur), ajoutez un
   autre favori puis retirez-en un : la liste se met à jour localement.
4. Rétablissez le réseau : les modifications sont envoyées au serveur
   (`PUT`/`DELETE /api/favoris/{id}/`) puis la liste est resynchronisée.
5. Menu « Gestion » ou « Profil » → « Publier un cantique » : renseignez
   numéro, titre, auteur facultatif, catégorie, langue, couplets/refrains
   (ajout, ordre, suppression) et éventuellement un MP3 ≤ 10 Mo, puis publiez.
6. Ouvrez le cantique, « Modifier », changez un texte, enregistrez.
7. « Supprimer ce cantique » : une confirmation est demandée, puis le
   cantique disparaît de la liste et du téléphone à la synchronisation.
8. « Gérer les membres » : réinitialisez le mot de passe d'un membre. Ses
   anciennes sessions sont fermées et il peut se connecter avec le nouveau.
9. Connectez-vous en **membre** : « Gestion » n'apparaît pas et
   `/gestion/cantiques/nouveau` affiche « Accès réservé aux administrateurs ».
10. Hors connexion, les écrans de gestion affichent un message clair et les
    boutons sont désactivés.

### Scénario de test manuel — confort de lecture

1. Basculez le thème avec le bouton lune/soleil de l'en-tête, rechargez la
   page : le choix est conservé.
2. Sur un cantique, appuyez sur `A+` : les paroles grandissent, le libellé
   change (`moyen`, `grand`, `très grand`) et le choix reste après rechargement.
3. Appuyez sur le bouton copier : un message confirme la copie (ou indique que
   l'appareil la refuse), puis collez le texte pour vérifier numéro, titre,
   auteur et paroles.
4. En administrateur, publiez un cantique avec un auteur, puis cherchez cet
   auteur dans la liste : le cantique est trouvé et « Par … » s'affiche.

## Exemple rapide (PowerShell)

```powershell
$api = "http://127.0.0.1:8000/api"
$inscription = @{ prenom = "Jean"; nom = "Dupont"; mot_de_passe = "mon-mdp" } | ConvertTo-Json
$jetons = Invoke-RestMethod -Uri "$api/auth/inscription/" -Method Post -ContentType "application/json" -Body $inscription
$entetes = @{ Authorization = "Bearer $($jetons.access)" }
Invoke-RestMethod -Uri "$api/cantiques/" -Headers $entetes
```

## Critères d'acceptation

- [x] Un membre ne peut ni publier, ni modifier, ni supprimer, même en appelant l'API directement.
- [x] Une inscription avec un mauvais code administrateur est refusée.
- [x] Le code administrateur n'apparaît ni dans le frontend ni dans Git (`.env` ignoré, `.env.example` vide).
- [x] Deux homonymes peuvent s'inscrire grâce au postnom.
- [x] Après une première synchronisation, les paroles se lisent en mode avion.
- [x] L'application s'installe sur un téléphone Android et iPhone (manifeste, icônes 192/512 + maskable, `apple-touch-icon`) et sur ordinateur.
- [x] Un cantique supprimé disparaît du téléphone à la synchronisation suivante.

### PWA — installation et mode hors connexion

- Le build de production (`npm run build`) génère `dist/manifest.webmanifest`
  et `dist/sw.js` : la coquille de l'application (HTML, CSS, JS, logo, icônes)
  est mise en cache par le service worker ; les navigations hors ligne retombent
  sur `index.html`, et un message confirme « Application prête à fonctionner
  hors connexion ».
- Les données (cantiques, favoris, audios téléchargés) restent dans IndexedDB :
  elles survivent au mode avion et sont resynchronisées au retour du réseau.
- Pour tester l'installation : servez le build (`npm run preview`) en **HTTPS**
  (ou via `localhost`), ouvrez l'application, puis « Installer l'application »
  (Android/ordinateur) ou « Sur l'écran d'accueil » (iPhone, Safari).
- Le manifeste propose trois raccourcis : Recherche, Recueil et Favoris.

### Design

- Palette vert profond et or chaud (repris du logo E.T.E.E), halos lumineux
  discrets en haut d'écran, cartes aux coins doux et ombres en deux couches,
  boutons dégradés avec retour tactile, barre de navigation flottante en
  verre dépoli sur mobile, animations d'entrée sobres (désactivées si
  l'utilisateur préfère réduire les animations).
- Icônes SVG au trait cohérent (style Lucide, dessinées dans
  `frontend/src/components/Icones.tsx`), toujours accompagnées d'un libellé
  lorsqu'elles sont dans la navigation.
- Interface responsive : mobile d'abord, liste sur deux colonnes et
  navigation dans l'en-tête à partir de 900 px ; thème clair/sombre et
  taille des paroles mémorisés sur l'appareil.
