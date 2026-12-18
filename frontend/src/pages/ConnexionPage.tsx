import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ErreurApi } from "../api/client";
import { Alerte } from "../components/Etats";
import { PageAuth } from "../components/PageAuth";
import { useAuth } from "../context/AuthContext";
import { useEnLigne } from "../hooks/useEnLigne";
import {
  erreursParChamp,
  estHorsLigne,
  MESSAGE_CONNEXION_HORS_LIGNE,
  messageErreur,
} from "../utils/erreurs";

interface EtatNavigation {
  depuis?: string;
}

export function ConnexionPage() {
  const { utilisateur, connecter } = useAuth();
  const enLigne = useEnLigne();
  const naviguer = useNavigate();
  const localisation = useLocation();
  const etatNavigation = localisation.state as EtatNavigation | null;

  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [postnom, setPostnom] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  if (utilisateur) {
    return <Navigate to="/" replace />;
  }

  function effacerErreur(champ: string) {
    setErreurs((actuelles) => {
      if (!(champ in actuelles)) return actuelles;
      const copie = { ...actuelles };
      delete copie[champ];
      return copie;
    });
  }

  async function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    setErreurs({});
    setErreurGenerale(null);

    if (!enLigne) {
      setErreurGenerale(MESSAGE_CONNEXION_HORS_LIGNE);
      return;
    }

    setEnvoi(true);
    try {
      await connecter({
        prenom: prenom.trim(),
        nom: nom.trim(),
        postnom: postnom.trim(),
        mot_de_passe: motDePasse,
      });
      const destination =
        etatNavigation?.depuis && etatNavigation.depuis.startsWith("/")
          ? etatNavigation.depuis
          : "/";
      naviguer(destination, { replace: true });
    } catch (probleme) {
      if (probleme instanceof ErreurApi) {
        const champs = erreursParChamp(probleme.donnees);
        const generale = champs.detail ?? champs.non_field_errors ?? null;
        delete champs.detail;
        delete champs.non_field_errors;
        setErreurs(champs);
        setErreurGenerale(
          generale ?? (Object.keys(champs).length === 0 ? probleme.message : null),
        );
      } else if (estHorsLigne(probleme)) {
        setErreurGenerale(MESSAGE_CONNEXION_HORS_LIGNE);
      } else {
        setErreurGenerale(messageErreur(probleme));
      }
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <PageAuth
      titre="Connexion"
      sousTitre="Entrez vos prénom, nom et mot de passe."
    >
      {!enLigne && (
        <Alerte variante="avertissement" role="status">
          Vous êtes hors connexion. La connexion nécessite une connexion Internet.
        </Alerte>
      )}
      {erreurGenerale && <Alerte variante="erreur">{erreurGenerale}</Alerte>}

      <form onSubmit={soumettre} noValidate>
        <div className="champ">
          <label htmlFor="connexion-prenom">Prénom</label>
          <input
            id="connexion-prenom"
            name="prenom"
            type="text"
            autoComplete="given-name"
            required
            value={prenom}
            onChange={(e) => {
              setPrenom(e.target.value);
              effacerErreur("prenom");
            }}
            aria-invalid={Boolean(erreurs.prenom)}
            aria-describedby={erreurs.prenom ? "erreur-connexion-prenom" : undefined}
          />
          {erreurs.prenom && (
            <p className="message-erreur-champ" id="erreur-connexion-prenom">
              {erreurs.prenom}
            </p>
          )}
        </div>

        <div className="champ">
          <label htmlFor="connexion-nom">Nom</label>
          <input
            id="connexion-nom"
            name="nom"
            type="text"
            autoComplete="family-name"
            required
            value={nom}
            onChange={(e) => {
              setNom(e.target.value);
              effacerErreur("nom");
            }}
            aria-invalid={Boolean(erreurs.nom)}
            aria-describedby={erreurs.nom ? "erreur-connexion-nom" : undefined}
          />
          {erreurs.nom && (
            <p className="message-erreur-champ" id="erreur-connexion-nom">
              {erreurs.nom}
            </p>
          )}
        </div>

        <div className="champ">
          <label htmlFor="connexion-postnom">
            Postnom <span className="champ__facultatif">(facultatif)</span>
          </label>
          <input
            id="connexion-postnom"
            name="postnom"
            type="text"
            autoComplete="additional-name"
            value={postnom}
            onChange={(e) => setPostnom(e.target.value)}
            aria-describedby="aide-connexion-postnom"
          />
          <p className="champ__aide" id="aide-connexion-postnom">
            Utile uniquement si une autre personne porte déjà le même prénom et
            le même nom.
          </p>
        </div>

        <div className="champ">
          <label htmlFor="connexion-mot-de-passe">Mot de passe</label>
          <input
            id="connexion-mot-de-passe"
            name="mot_de_passe"
            type="password"
            autoComplete="current-password"
            required
            value={motDePasse}
            onChange={(e) => {
              setMotDePasse(e.target.value);
              effacerErreur("mot_de_passe");
            }}
            aria-invalid={Boolean(erreurs.mot_de_passe)}
            aria-describedby={
              erreurs.mot_de_passe ? "erreur-connexion-mot-de-passe" : undefined
            }
          />
          {erreurs.mot_de_passe && (
            <p className="message-erreur-champ" id="erreur-connexion-mot-de-passe">
              {erreurs.mot_de_passe}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="bouton bouton--primaire bouton--bloc"
          disabled={envoi}
        >
          {envoi ? "Connexion…" : "Se connecter"}
        </button>
      </form>

      <p className="lien-bas">
        Pas encore de compte ? <Link to="/inscription">Créer un compte</Link>
      </p>
      <p className="lien-bas lien-bas--discret">
        Mot de passe oublié ? Demandez à un administrateur de le réinitialiser.
      </p>
    </PageAuth>
  );
}
