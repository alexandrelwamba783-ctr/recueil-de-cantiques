import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { apiJson, estErreurSession } from "../../api/client";
import { Alerte, Chargement, EtatVide } from "../../components/Etats";
import { IconeRetour } from "../../components/Icones";
import { useEnLigne } from "../../hooks/useEnLigne";
import type { Utilisateur } from "../../types";
import { formaterDate } from "../../utils/date";
import {
  erreursParChamp,
  estHorsLigne,
  MESSAGE_GESTION_HORS_LIGNE,
  messageErreur,
} from "../../utils/erreurs";

type EtatChargement = "chargement" | "pret" | "erreur";

export function MembresPage() {
  const enLigne = useEnLigne();
  const [membres, setMembres] = useState<Utilisateur[]>([]);
  const [etatChargement, setEtatChargement] = useState<EtatChargement>("chargement");
  const [erreurChargement, setErreurChargement] = useState<string | null>(null);
  const [membreChoisi, setMembreChoisi] = useState<Utilisateur | null>(null);
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreurFormulaire, setErreurFormulaire] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [succes, setSucces] = useState<string | null>(null);

  const charger = useCallback(async () => {
    if (!navigator.onLine) {
      setEtatChargement("erreur");
      setErreurChargement(MESSAGE_GESTION_HORS_LIGNE);
      return;
    }
    setEtatChargement("chargement");
    setErreurChargement(null);
    try {
      const liste = await apiJson<Utilisateur[]>("/membres/");
      setMembres(liste);
      setEtatChargement("pret");
    } catch (probleme) {
      if (estErreurSession(probleme)) return;
      setEtatChargement("erreur");
      setErreurChargement(
        estHorsLigne(probleme) ? MESSAGE_GESTION_HORS_LIGNE : messageErreur(probleme),
      );
    }
  }, []);

  useEffect(() => {
    if (enLigne) {
      void charger();
    } else {
      setEtatChargement("erreur");
      setErreurChargement(MESSAGE_GESTION_HORS_LIGNE);
    }
  }, [enLigne, charger]);

  function ouvrirReinitialisation(membre: Utilisateur) {
    setMembreChoisi(membre);
    setMotDePasse("");
    setConfirmation("");
    setErreurFormulaire(null);
    setSucces(null);
  }

  function fermerReinitialisation() {
    setMembreChoisi(null);
    setMotDePasse("");
    setConfirmation("");
    setErreurFormulaire(null);
  }

  async function reinitialiser(evenement: FormEvent) {
    evenement.preventDefault();
    if (!membreChoisi || envoi) return;
    setErreurFormulaire(null);

    if (!enLigne) {
      setErreurFormulaire(MESSAGE_GESTION_HORS_LIGNE);
      return;
    }
    if (!motDePasse) {
      setErreurFormulaire("Le nouveau mot de passe est obligatoire.");
      return;
    }
    if (motDePasse !== confirmation) {
      setErreurFormulaire("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setEnvoi(true);
    try {
      const reponse = await apiJson<{ detail: string }>(
        `/membres/${membreChoisi.id}/mot-de-passe/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mot_de_passe: motDePasse }),
        },
      );
      setSucces(
        `Mot de passe de ${nomComplet(membreChoisi)} réinitialisé. ${
          reponse.detail.includes("anciennes sessions")
            ? "Ses anciennes sessions sont fermées."
            : ""
        }`.trim(),
      );
      setMembreChoisi(null);
      setMotDePasse("");
      setConfirmation("");
    } catch (probleme) {
      if (estErreurSession(probleme)) return;
      if (estHorsLigne(probleme)) {
        setErreurFormulaire(MESSAGE_GESTION_HORS_LIGNE);
      } else {
        const champs = erreursParChamp(
          probleme && typeof probleme === "object" && "donnees" in probleme
            ? (probleme as { donnees: unknown }).donnees
            : null,
        );
        setErreurFormulaire(
          champs.mot_de_passe ?? messageErreur(probleme),
        );
      }
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="page-gestion">
      <Link
        to="/compte"
        className="lien-retour"
        aria-label="Retour au compte"
        title="Retour au compte"
      >
        <IconeRetour taille={18} />
      </Link>

      <h1 className="titre-page">Membres</h1>
      <p className="sous-titre-page page-gestion__intro">
        Réinitialisez le mot de passe d'un membre : ses anciennes sessions sont
        immédiatement fermées.
      </p>

      {!enLigne && (
        <Alerte variante="avertissement" role="status">
          Vous êtes hors connexion. La gestion des membres nécessite une
          connexion Internet.
        </Alerte>
      )}

      {succes && (
        <Alerte variante="succes" role="status">
          {succes}
        </Alerte>
      )}

      {etatChargement === "chargement" && (
        <Chargement message="Chargement des membres…" />
      )}

      {etatChargement === "erreur" && (
        <div className="etat-erreur">
          <Alerte variante="erreur">
            {erreurChargement ?? "Impossible de charger la liste des membres."}
          </Alerte>
          <button
            type="button"
            className="bouton bouton--primaire"
            onClick={() => void charger()}
            disabled={!enLigne}
          >
            Réessayer
          </button>
        </div>
      )}

      {etatChargement === "pret" && membres.length === 0 && (
        <EtatVide
          titre="Aucun membre inscrit"
          description="Les comptes créés depuis l'écran d'inscription apparaîtront ici."
        />
      )}

      {etatChargement === "pret" && membres.length > 0 && (
        <ul className="liste-membres">
          {membres.map((membre) => {
            const actif = membreChoisi?.id === membre.id;
            return (
              <li key={membre.id} className="carte fiche-membre">
                <div className="fiche-membre__infos">
                  <p className="fiche-membre__nom">{nomComplet(membre)}</p>
                  <p className="fiche-membre__meta">
                    <span className="fiche-membre__identifiant">
                      @{membre.identifiant}
                    </span>
                    {membre.date_inscription && (
                      <span>
                        {" "}
                        · Inscrit le {formaterDate(membre.date_inscription)}
                      </span>
                    )}
                  </p>
                </div>

                {!actif && (
                  <button
                    type="button"
                    className="bouton bouton--secondaire bouton--petit"
                    onClick={() => ouvrirReinitialisation(membre)}
                    disabled={!enLigne}
                  >
                    Réinitialiser le mot de passe
                  </button>
                )}

                {actif && (
                  <form
                    className="reinit-formulaire"
                    onSubmit={reinitialiser}
                    noValidate
                  >
                    <h2 className="reinit-formulaire__titre">
                      Nouveau mot de passe pour {nomComplet(membre)}
                    </h2>
                    {erreurFormulaire && (
                      <Alerte variante="erreur">{erreurFormulaire}</Alerte>
                    )}
                    <div className="champ">
                      <label htmlFor={`nouveau-mdp-${membre.id}`}>
                        Nouveau mot de passe
                      </label>
                      <input
                        id={`nouveau-mdp-${membre.id}`}
                        type="password"
                        autoComplete="new-password"
                        value={motDePasse}
                        onChange={(e) => setMotDePasse(e.target.value)}
                        required
                      />
                    </div>
                    <div className="champ">
                      <label htmlFor={`confirmation-mdp-${membre.id}`}>
                        Confirmer le mot de passe
                      </label>
                      <input
                        id={`confirmation-mdp-${membre.id}`}
                        type="password"
                        autoComplete="new-password"
                        value={confirmation}
                        onChange={(e) => setConfirmation(e.target.value)}
                        required
                      />
                    </div>
                    <div className="reinit-formulaire__actions">
                      <button
                        type="submit"
                        className="bouton bouton--primaire bouton--petit"
                        disabled={envoi || !enLigne}
                      >
                        {envoi ? "Réinitialisation…" : "Réinitialiser"}
                      </button>
                      <button
                        type="button"
                        className="bouton bouton--secondaire bouton--petit"
                        onClick={fermerReinitialisation}
                        disabled={envoi}
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function nomComplet(utilisateur: Utilisateur): string {
  return [utilisateur.prenom, utilisateur.nom, utilisateur.postnom]
    .filter(Boolean)
    .join(" ");
}
