import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ErreurApi } from "../api/client";
import { Alerte } from "../components/Etats";
import { PageAuth } from "../components/PageAuth";
import { useAuth } from "../context/AuthContext";
import { useEnLigne } from "../hooks/useEnLigne";
import {
  erreursParChamp,
  estHorsLigne,
  MESSAGE_INSCRIPTION_HORS_LIGNE,
  messageErreur,
} from "../utils/erreurs";

export function InscriptionPage() {
  const { utilisateur, inscrire } = useAuth();
  const enLigne = useEnLigne();
  const naviguer = useNavigate();
  const refPostnom = useRef<HTMLInputElement>(null);
  const refCode = useRef<HTMLInputElement>(null);

  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [postnom, setPostnom] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [estAdministrateur, setEstAdministrateur] = useState(false);
  const [codeAdministrateur, setCodeAdministrateur] = useState("");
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
      setErreurGenerale(MESSAGE_INSCRIPTION_HORS_LIGNE);
      return;
    }

    setEnvoi(true);
    try {
      await inscrire({
        prenom: prenom.trim(),
        nom: nom.trim(),
        postnom: postnom.trim(),
        mot_de_passe: motDePasse,
        est_administrateur: estAdministrateur,
        code_administrateur: estAdministrateur ? codeAdministrateur : "",
      });
      naviguer("/", { replace: true });
    } catch (probleme) {
      if (probleme instanceof ErreurApi) {
        const champs = erreursParChamp(probleme.donnees);
        const generale = champs.detail ?? champs.non_field_errors ?? null;
        delete champs.detail;
        delete champs.non_field_errors;
        setErreurs(champs);
        if (Object.keys(champs).length === 0 || generale) {
          setErreurGenerale(generale ?? probleme.message);
        }
        if (champs.postnom) {
          refPostnom.current?.focus();
          refPostnom.current?.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        if (champs.code_administrateur) {
          refCode.current?.focus();
        }
      } else if (estHorsLigne(probleme)) {
        setErreurGenerale(MESSAGE_INSCRIPTION_HORS_LIGNE);
      } else {
        setErreurGenerale(messageErreur(probleme));
      }
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <PageAuth
      titre="Créer un compte"
      sousTitre="Rejoignez le recueil pour consulter les cantiques."
    >
      {!enLigne && (
        <Alerte variante="avertissement" role="status">
          Vous êtes hors connexion. L'inscription nécessite une connexion Internet.
        </Alerte>
      )}
      {erreurGenerale && <Alerte variante="erreur">{erreurGenerale}</Alerte>}

      <form onSubmit={soumettre} noValidate>
        <div className="champ">
          <label htmlFor="inscription-prenom">Prénom</label>
          <input
            id="inscription-prenom"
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
            aria-describedby={erreurs.prenom ? "erreur-prenom" : undefined}
          />
          {erreurs.prenom && (
            <p className="message-erreur-champ" id="erreur-prenom">
              {erreurs.prenom}
            </p>
          )}
        </div>

        <div className="champ">
          <label htmlFor="inscription-nom">Nom</label>
          <input
            id="inscription-nom"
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
            aria-describedby={erreurs.nom ? "erreur-nom" : undefined}
          />
          {erreurs.nom && (
            <p className="message-erreur-champ" id="erreur-nom">
              {erreurs.nom}
            </p>
          )}
        </div>

        <div className="champ">
          <label htmlFor="inscription-postnom">
            Postnom <span className="champ__facultatif">(facultatif)</span>
          </label>
          <input
            ref={refPostnom}
            id="inscription-postnom"
            name="postnom"
            type="text"
            autoComplete="additional-name"
            value={postnom}
            onChange={(e) => {
              setPostnom(e.target.value);
              effacerErreur("postnom");
            }}
            aria-invalid={Boolean(erreurs.postnom)}
            aria-describedby={
              erreurs.postnom ? "erreur-postnom" : "aide-postnom"
            }
          />
          <p className="champ__aide" id="aide-postnom">
            À renseigner si une autre personne porte déjà le même prénom et le
            même nom.
          </p>
          {erreurs.postnom && (
            <p className="message-erreur-champ" id="erreur-postnom">
              {erreurs.postnom}
            </p>
          )}
        </div>

        <div className="champ">
          <label htmlFor="inscription-mot-de-passe">Mot de passe</label>
          <input
            id="inscription-mot-de-passe"
            name="mot_de_passe"
            type="password"
            autoComplete="new-password"
            required
            value={motDePasse}
            onChange={(e) => {
              setMotDePasse(e.target.value);
              effacerErreur("mot_de_passe");
            }}
            aria-invalid={Boolean(erreurs.mot_de_passe)}
            aria-describedby={
              erreurs.mot_de_passe ? "erreur-mot-de-passe" : undefined
            }
          />
          {erreurs.mot_de_passe && (
            <p className="message-erreur-champ" id="erreur-mot-de-passe">
              {erreurs.mot_de_passe}
            </p>
          )}
        </div>

        <div className="bloc-admin">
          <label className="case" htmlFor="inscription-admin">
            <input
              id="inscription-admin"
              type="checkbox"
              checked={estAdministrateur}
              onChange={(e) => {
                setEstAdministrateur(e.target.checked);
                if (!e.target.checked) {
                  setCodeAdministrateur("");
                  effacerErreur("code_administrateur");
                }
              }}
            />
            <span>Je suis administrateur</span>
          </label>

          {estAdministrateur && (
            <div className="champ champ--code-admin">
              <label htmlFor="inscription-code-admin">Code administrateur</label>
              <input
                ref={refCode}
                id="inscription-code-admin"
                name="code_administrateur"
                type="password"
                autoComplete="off"
                value={codeAdministrateur}
                onChange={(e) => {
                  setCodeAdministrateur(e.target.value);
                  effacerErreur("code_administrateur");
                }}
                aria-invalid={Boolean(erreurs.code_administrateur)}
                aria-describedby={
                  erreurs.code_administrateur
                    ? "erreur-code-admin"
                    : "aide-code-admin"
                }
              />
              <p className="champ__aide" id="aide-code-admin">
                Code fourni par le responsable du recueil.
              </p>
              {erreurs.code_administrateur && (
                <p className="message-erreur-champ" id="erreur-code-admin">
                  {erreurs.code_administrateur}
                </p>
              )}
            </div>
          )}
        </div>

        {erreurs.identifiant && (
          <Alerte variante="erreur">{erreurs.identifiant}</Alerte>
        )}

        <button
          type="submit"
          className="bouton bouton--primaire bouton--bloc"
          disabled={envoi}
        >
          {envoi ? "Création du compte…" : "Créer mon compte"}
        </button>
      </form>

      <p className="lien-bas">
        Vous avez déjà un compte ? <Link to="/connexion">Se connecter</Link>
      </p>
    </PageAuth>
  );
}
