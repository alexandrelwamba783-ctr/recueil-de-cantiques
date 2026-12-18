import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CarteCantique } from "../components/CarteCantique";
import { Alerte, Chargement, EtatVide } from "../components/Etats";
import { FiltresCategories } from "../components/FiltresCategories";
import { IconePlus } from "../components/Icones";
import { useAuth } from "../context/AuthContext";
import { useSync } from "../context/SyncContext";
import { db } from "../db/db";
import { useEnLigne } from "../hooks/useEnLigne";
import { listerCategories } from "../utils/categories";

export function RecueilPage() {
  const { estAdmin } = useAuth();
  const { etat, erreur, relancer } = useSync();
  const enLigne = useEnLigne();
  const cantiques = useLiveQuery(
    () => db.cantiques.orderBy("numero").toArray(),
    [],
  );
  const [parametres, setParametres] = useSearchParams();
  const categorieParam = parametres.get("categorie") ?? "";

  const categories = useMemo(
    () => listerCategories(cantiques ?? []),
    [cantiques],
  );
  const categorieActive = categories.includes(categorieParam)
    ? categorieParam
    : "";

  const resultats = useMemo(() => {
    if (!cantiques) return [];
    if (!categorieActive) return cantiques;
    return cantiques.filter(
      (cantique) => cantique.categorie.trim() === categorieActive,
    );
  }, [cantiques, categorieActive]);

  const chargementInitial =
    cantiques === undefined ||
    (cantiques.length === 0 && (etat === "inattente" || etat === "en_cours"));
  const erreurSansDonnees =
    cantiques !== undefined && cantiques.length === 0 && etat === "erreur";

  function choisirCategorie(categorie: string) {
    const suivants = new URLSearchParams(parametres);
    if (categorie) {
      suivants.set("categorie", categorie);
    } else {
      suivants.delete("categorie");
    }
    setParametres(suivants, { replace: true });
  }

  return (
    <div className="page-liste">
      <div className="page-liste__entete">
        <div>
          <h1 className="titre-page">Recueil</h1>
          {cantiques && cantiques.length > 0 && (
            <p className="sous-titre-page" aria-live="polite">
              {resultats.length} cantique{resultats.length > 1 ? "s" : ""}
              {categorieActive ? ` · ${categorieActive}` : ""}
            </p>
          )}
        </div>
        {estAdmin && (
          <Link
            to="/gestion/cantiques/nouveau"
            className="bouton bouton--secondaire bouton--petit"
            aria-label="Nouveau cantique"
            title="Nouveau cantique"
          >
            <IconePlus taille={18} />
          </Link>
        )}
      </div>

      {enLigne && etat === "erreur" && cantiques && cantiques.length > 0 && (
        <Alerte variante="avertissement" role="status">
          <p>
            La mise à jour n'a pas abouti. Vous consultez la copie enregistrée
            sur cet appareil.
          </p>
          <button
            type="button"
            className="bouton bouton--secondaire bouton--petit"
            onClick={() => void relancer()}
          >
            Réessayer
          </button>
        </Alerte>
      )}

      {chargementInitial ? (
        <Chargement message="Chargement du recueil…" />
      ) : erreurSansDonnees ? (
        <div className="etat-erreur">
          <Alerte variante="erreur">
            {erreur ?? "Impossible de charger les cantiques pour le moment."}
          </Alerte>
          <button
            type="button"
            className="bouton bouton--primaire"
            onClick={() => void relancer()}
            disabled={!enLigne}
          >
            Réessayer
          </button>
        </div>
      ) : cantiques && cantiques.length === 0 ? (
        <EtatVide
          titre="Aucun cantique pour le moment"
          description="Le recueil est vide. Les cantiques publiés par un administrateur apparaîtront ici."
        >
          {estAdmin && (
            <Link
              to="/gestion/cantiques/nouveau"
              className="bouton bouton--primaire"
            >
              Publier un cantique
            </Link>
          )}
        </EtatVide>
      ) : (
        <>
          <FiltresCategories
            cantiques={cantiques ?? []}
            categorieActive={categorieActive}
            onChoisir={choisirCategorie}
          />

          {resultats.length === 0 ? (
            <EtatVide
              titre="Aucun cantique dans cette catégorie"
              description="Choisissez une autre catégorie ou affichez tout le recueil."
            >
              <button
                type="button"
                className="bouton bouton--secondaire"
                onClick={() => choisirCategorie("")}
              >
                Afficher tout le recueil
              </button>
            </EtatVide>
          ) : (
            <ul className="liste-cantiques">
              {resultats.map((cantique) => (
                <CarteCantique key={cantique.id} cantique={cantique} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
