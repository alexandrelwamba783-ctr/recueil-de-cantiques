import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ajouterCategorieApi,
  listerCategoriesApi,
  supprimerCategorieApi,
} from "../../api/categories";
import { estErreurSession } from "../../api/client";
import { Alerte, Chargement, EtatVide } from "../../components/Etats";
import { IconePoubelle, IconeRetour } from "../../components/Icones";
import { useToast } from "../../context/ToastContext";
import { db } from "../../db/db";
import { useEnLigne } from "../../hooks/useEnLigne";
import type { CategorieServeur } from "../../types";
import { nombreDansCategorie } from "../../utils/categories";
import { formaterDate } from "../../utils/date";
import {
  erreursParChamp,
  estHorsLigne,
  MESSAGE_GESTION_HORS_LIGNE,
  messageErreur,
} from "../../utils/erreurs";

type EtatChargement = "chargement" | "pret" | "erreur";

export function CategoriesPage() {
  const enLigne = useEnLigne();
  const { notifier } = useToast();
  const [categories, setCategories] = useState<CategorieServeur[]>([]);
  const [etatChargement, setEtatChargement] = useState<EtatChargement>("chargement");
  const [erreurChargement, setErreurChargement] = useState<string | null>(null);
  const [nom, setNom] = useState("");
  const [erreurNom, setErreurNom] = useState<string | null>(null);
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [suppressionId, setSuppressionId] = useState<number | null>(null);

  const cantiques = useLiveQuery(() => db.cantiques.toArray(), []);

  const charger = useCallback(async () => {
    if (!navigator.onLine) {
      setEtatChargement("erreur");
      setErreurChargement(MESSAGE_GESTION_HORS_LIGNE);
      return;
    }
    setEtatChargement("chargement");
    setErreurChargement(null);
    try {
      const liste = await listerCategoriesApi();
      setCategories(liste);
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

  async function ajouter(evenement: FormEvent) {
    evenement.preventDefault();
    if (envoi) return;
    setErreurNom(null);
    setErreurGenerale(null);
    const valeur = nom.trim();
    if (!valeur) {
      setErreurNom("Le nom de la catégorie est obligatoire.");
      return;
    }
    if (!enLigne) {
      setErreurGenerale(MESSAGE_GESTION_HORS_LIGNE);
      return;
    }
    setEnvoi(true);
    try {
      const creee = await ajouterCategorieApi(valeur);
      setCategories((precedentes) =>
        [...precedentes, creee].sort((a, b) => a.nom.localeCompare(b.nom, "fr")),
      );
      setNom("");
      notifier("Catégorie ajoutée");
    } catch (probleme) {
      if (estErreurSession(probleme)) return;
      if (estHorsLigne(probleme)) {
        setErreurGenerale(MESSAGE_GESTION_HORS_LIGNE);
        return;
      }
      const erreurs = erreursParChamp(probleme);
      setErreurNom(erreurs.nom ?? null);
      if (!erreurs.nom) setErreurGenerale(messageErreur(probleme));
    } finally {
      setEnvoi(false);
    }
  }

  async function supprimer(categorie: CategorieServeur) {
    if (suppressionId !== null) return;
    const utilisee = nombreDansCategorie(cantiques ?? [], categorie.nom);
    if (utilisee > 0) return;
    if (
      !window.confirm(
        `Supprimer la catégorie « ${categorie.nom} » ? Les cantiques existants ne sont pas modifiés.`,
      )
    ) {
      return;
    }
    if (!enLigne) {
      setErreurGenerale(MESSAGE_GESTION_HORS_LIGNE);
      return;
    }
    setSuppressionId(categorie.id);
    setErreurGenerale(null);
    try {
      await supprimerCategorieApi(categorie.id);
      setCategories((precedentes) =>
        precedentes.filter((c) => c.id !== categorie.id),
      );
      notifier("Catégorie supprimée");
    } catch (probleme) {
      if (estErreurSession(probleme)) return;
      setErreurGenerale(
        estHorsLigne(probleme) ? MESSAGE_GESTION_HORS_LIGNE : messageErreur(probleme),
      );
    } finally {
      setSuppressionId(null);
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

      <h1 className="titre-page">Catégories</h1>
      <p className="sous-titre-page page-gestion__intro">
        Ajoutez les catégories proposées lors de la publication d’un cantique.
        Une catégorie utilisée par des cantiques ne peut pas être supprimée.
      </p>

      {erreurGenerale && (
        <Alerte variante="erreur">{erreurGenerale}</Alerte>
      )}

      <form className="carte formulaire-categorie" onSubmit={(e) => void ajouter(e)}>
        <div className="champ">
          <label htmlFor="nouvelle-categorie">Nom de la nouvelle catégorie</label>
          <input
            id="nouvelle-categorie"
            name="nom"
            type="text"
            value={nom}
            onChange={(e) => {
              setNom(e.target.value);
              setErreurNom(null);
            }}
            aria-invalid={Boolean(erreurNom)}
            autoComplete="off"
          />
          {erreurNom && <p className="message-erreur-champ">{erreurNom}</p>}
        </div>
        <button
          type="submit"
          className="bouton bouton--primaire"
          disabled={envoi || !enLigne}
        >
          Ajouter
        </button>
      </form>

      {etatChargement === "chargement" ? (
        <Chargement message="Chargement des catégories…" />
      ) : etatChargement === "erreur" ? (
        <div className="etat-erreur">
          <Alerte variante="erreur">
            {erreurChargement ?? "Impossible de charger les catégories."}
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
      ) : categories.length === 0 ? (
        <EtatVide
          titre="Aucune catégorie pour le moment"
          description="Ajoutez votre première catégorie ci-dessus. Elle sera proposée dans le formulaire de publication."
        />
      ) : (
        <ul className="liste-categories-gestion">
          {categories.map((categorie) => {
            const utilisee = nombreDansCategorie(cantiques ?? [], categorie.nom);
            const info = `${utilisee} cantique${utilisee > 1 ? "s" : ""} · créée le ${formaterDate(categorie.cree_le)}`;
            return (
              <li key={categorie.id} className="carte ligne-categorie">
                <div className="ligne-categorie__textes">
                  <span className="ligne-categorie__nom">{categorie.nom}</span>
                  <span className="ligne-categorie__info">{info}</span>
                </div>
                <button
                  type="button"
                  className="bouton-icone bouton-icone--danger"
                  onClick={() => void supprimer(categorie)}
                  disabled={utilisee > 0 || suppressionId !== null || !enLigne}
                  aria-label={`Supprimer la catégorie ${categorie.nom}`}
                  title={
                    utilisee > 0
                      ? "Catégorie utilisée par des cantiques"
                      : "Supprimer la catégorie"
                  }
                >
                  <IconePoubelle taille={18} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
