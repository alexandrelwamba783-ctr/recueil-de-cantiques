import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { CarteCantique } from "../components/CarteCantique";
import { Alerte, Chargement, EtatVide } from "../components/Etats";
import { FiltresCategories } from "../components/FiltresCategories";
import { IconeCroix, IconeLoupe } from "../components/Icones";
import { useSync } from "../context/SyncContext";
import { db } from "../db/db";
import { useEnLigne } from "../hooks/useEnLigne";
import { listerCategories } from "../utils/categories";
import {
  correspondRecherche,
  decouperTermes,
  normaliserTexte,
} from "../utils/texte";

export function RecherchePage() {
  const { etat, erreur, relancer } = useSync();
  const enLigne = useEnLigne();
  const cantiques = useLiveQuery(
    () => db.cantiques.orderBy("numero").toArray(),
    [],
  );
  const [parametres, setParametres] = useSearchParams();
  const requete = parametres.get("q") ?? "";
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
    const termes = decouperTermes(requete);
    const categorieCherchee = normaliserTexte(categorieActive);
    return cantiques.filter((cantique) => {
      if (
        categorieCherchee &&
        normaliserTexte(cantique.categorie.trim()) !== categorieCherchee
      ) {
        return false;
      }
      return correspondRecherche(cantique, termes);
    });
  }, [cantiques, requete, categorieActive]);

  const filtreActif = requete.trim() !== "" || categorieActive !== "";
  const chargementInitial =
    cantiques === undefined ||
    (cantiques.length === 0 && (etat === "inattente" || etat === "en_cours"));
  const erreurSansDonnees =
    cantiques !== undefined && cantiques.length === 0 && etat === "erreur";

  function majParametre(cle: "q" | "categorie", valeur: string) {
    const suivants = new URLSearchParams(parametres);
    if (valeur) {
      suivants.set(cle, valeur);
    } else {
      suivants.delete(cle);
    }
    setParametres(suivants, { replace: true });
  }

  function reinitialiser() {
    const suivants = new URLSearchParams(parametres);
    suivants.delete("q");
    suivants.delete("categorie");
    setParametres(suivants, { replace: true });
  }

  return (
    <div className="page-recherche">
      <div className="page-liste__entete">
        <div>
          <h1 className="titre-page">Recherche</h1>
          {cantiques && cantiques.length > 0 && (
            <p className="sous-titre-page" aria-live="polite">
              {filtreActif
                ? `${resultats.length} résultat${resultats.length > 1 ? "s" : ""}`
                : "Numéro, titre, auteur ou paroles"}
            </p>
          )}
        </div>
      </div>

      {enLigne && etat === "erreur" && cantiques && cantiques.length > 0 && (
        <Alerte variante="avertissement" role="status">
          <p>
            La mise à jour n'a pas abouti. La recherche porte sur la copie
            enregistrée sur cet appareil.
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
          titre="Aucun cantique à rechercher"
          description="Le recueil est vide pour le moment. Les cantiques publiés apparaîtront ici."
        />
      ) : (
        <>
          <div className="recherche recherche--principale" role="search">
            <span className="recherche__icone" aria-hidden="true">
              <IconeLoupe taille={20} />
            </span>
            <input
              type="search"
              className="recherche__champ"
              placeholder="Numéro, titre, auteur ou paroles…"
              aria-label="Rechercher un cantique par numéro, titre, auteur ou paroles"
              value={requete}
              onChange={(evenement) =>
                majParametre("q", evenement.target.value)
              }
              autoComplete="off"
              autoFocus
              enterKeyHint="search"
            />
            {requete !== "" && (
              <button
                type="button"
                className="recherche__effacer"
                onClick={() => majParametre("q", "")}
                aria-label="Effacer la recherche"
                title="Effacer la recherche"
              >
                <IconeCroix taille={17} />
              </button>
            )}
          </div>

          <FiltresCategories
            cantiques={cantiques ?? []}
            categorieActive={categorieActive}
            onChoisir={(categorie) => majParametre("categorie", categorie)}
          />

          {!filtreActif ? (
            <EtatVide
              titre="Que cherchez-vous ?"
              description="Tapez un numéro, un titre, un auteur ou des mots des paroles. La recherche fonctionne aussi hors connexion."
            />
          ) : resultats.length === 0 ? (
            <EtatVide
              titre="Aucun résultat"
              description={
                requete.trim()
                  ? `Aucun cantique ne correspond à « ${requete.trim()} ».`
                  : "Aucun cantique dans cette catégorie."
              }
            >
              <button
                type="button"
                className="bouton bouton--secondaire"
                onClick={reinitialiser}
              >
                Effacer la recherche et les filtres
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
