import { useLiveQuery } from "dexie-react-hooks";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CarteCantique } from "../components/CarteCantique";
import { Alerte, Chargement, EtatVide } from "../components/Etats";
import {
  IconeCoeur,
  IconeEtiquette,
  IconeLoupe,
  IconeMembres,
  IconePlus,
  IconeRecueil,
} from "../components/Icones";
import { useAuth } from "../context/AuthContext";
import { useSync } from "../context/SyncContext";
import { db } from "../db/db";
import { useEnLigne } from "../hooks/useEnLigne";
import {
  listerCategories,
  nombreDansCategorie,
} from "../utils/categories";
import { formaterDateDuJour } from "../utils/date";
import {
  effacerDernierCantiqueId,
  lireDernierCantiqueId,
} from "../utils/dernierCantique";

export function AccueilPage() {
  const { utilisateur, estAdmin } = useAuth();
  const { etat, erreur, relancer } = useSync();
  const enLigne = useEnLigne();
  const cantiques = useLiveQuery(
    () => db.cantiques.orderBy("numero").toArray(),
    [],
  );
  const favoris = useLiveQuery(() => db.favoris.toArray(), []);

  const categories = useMemo(
    () => listerCategories(cantiques ?? []),
    [cantiques],
  );

  const [numeroJour] = useState(() => Math.floor(Date.now() / 86_400_000));
  const cantiqueDuJour = useMemo(() => {
    if (!cantiques || cantiques.length === 0) return null;
    return cantiques[numeroJour % cantiques.length];
  }, [cantiques, numeroJour]);

  const nombreFavoris = favoris?.length ?? 0;

  const [dernierId, setDernierId] = useState<number | null>(() =>
    lireDernierCantiqueId(),
  );
  const cantiqueEnCours = useMemo(
    () =>
      dernierId === null
        ? null
        : (cantiques?.find((cantique) => cantique.id === dernierId) ?? null),
    [cantiques, dernierId],
  );

  function oublierDernierCantique() {
    effacerDernierCantiqueId();
    setDernierId(null);
  }
  const chargementInitial =
    cantiques === undefined ||
    (cantiques.length === 0 && (etat === "inattente" || etat === "en_cours"));
  const erreurSansDonnees =
    cantiques !== undefined && cantiques.length === 0 && etat === "erreur";

  return (
    <div className="page-accueil">
      <section className="accueil-hero" aria-labelledby="accueil-titre">
        <div className="accueil-hero__texte">
          <p className="accueil-hero__surtitre">{formaterDateDuJour()}</p>
          <h1 className="titre-page accueil-hero__titre" id="accueil-titre">
            Bonjour, {utilisateur?.prenom}
          </h1>
          <p className="accueil-hero__sous-titre">
            Votre recueil de cantiques, à portée de main — même sans connexion.
          </p>
          <Link
            to="/recherche"
            className="accueil-recherche"
            aria-label="Rechercher un cantique"
            title="Rechercher un cantique"
          >
            <IconeLoupe taille={20} />
          </Link>
        </div>
        <img
          src="/logo-ete.png"
          alt="Logo de l'Église des Témoins de l'Évangile Éternel"
          className="accueil-hero__logo"
          width={96}
          height={96}
        />
      </section>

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
          titre="Bienvenue dans votre recueil"
          description="Le recueil est encore vide. Les cantiques publiés par un administrateur apparaîtront ici."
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
          <section className="accueil-stats" aria-label="Aperçu du recueil">
            <Link to="/recueil" className="accueil-stat">
              <span className="accueil-stat__icone" aria-hidden="true">
                <IconeRecueil taille={20} />
              </span>
              <span className="accueil-stat__valeur">{cantiques?.length}</span>
              <span className="accueil-stat__libelle">Cantiques</span>
            </Link>
            <Link to="/favoris" className="accueil-stat">
              <span className="accueil-stat__icone" aria-hidden="true">
                <IconeCoeur taille={20} />
              </span>
              <span className="accueil-stat__valeur">{nombreFavoris}</span>
              <span className="accueil-stat__libelle">Favoris</span>
            </Link>
            <div className="accueil-stat accueil-stat--statique">
              <span className="accueil-stat__icone" aria-hidden="true">
                <IconeEtiquette taille={20} />
              </span>
              <span className="accueil-stat__valeur">{categories.length}</span>
              <span className="accueil-stat__libelle">Catégories</span>
            </div>
          </section>

          {cantiqueEnCours && (
            <section
              className="accueil-section"
              aria-labelledby="accueil-continuer"
            >
              <div className="accueil-section__entete">
                <h2 className="accueil-section__titre" id="accueil-continuer">
                  Continuer la lecture
                </h2>
                <button
                  type="button"
                  className="accueil-section__lien bouton-lien"
                  onClick={oublierDernierCantique}
                >
                  Effacer
                </button>
              </div>
              <ul className="liste-cantiques liste-cantiques--unique">
                <CarteCantique cantique={cantiqueEnCours} />
              </ul>
            </section>
          )}

          {categories.length > 0 && (
            <section
              className="accueil-section"
              aria-labelledby="accueil-categories"
            >
              <div className="accueil-section__entete">
                <h2 className="accueil-section__titre" id="accueil-categories">
                  Catégories
                </h2>
                <Link to="/recueil" className="accueil-section__lien">
                  Tout le recueil
                </Link>
              </div>
              <div className="accueil-categories">
                {categories.map((categorie) => (
                  <Link
                    key={categorie}
                    to={`/recueil?categorie=${encodeURIComponent(categorie)}`}
                    className="puce puce--lien"
                  >
                    {categorie}
                    <span className="puce__compte">
                      {nombreDansCategorie(cantiques ?? [], categorie)}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {cantiqueDuJour && (
            <section
              className="accueil-section"
              aria-labelledby="accueil-decouvrir"
            >
              <div className="accueil-section__entete">
                <h2 className="accueil-section__titre" id="accueil-decouvrir">
                  À découvrir aujourd'hui
                </h2>
              </div>
              <ul className="liste-cantiques liste-cantiques--unique">
                <CarteCantique cantique={cantiqueDuJour} />
              </ul>
            </section>
          )}

          {estAdmin && (
            <section
              className="accueil-section"
              aria-labelledby="accueil-administration"
            >
              <div className="accueil-section__entete">
                <h2
                  className="accueil-section__titre"
                  id="accueil-administration"
                >
                  Administration
                </h2>
              </div>
              <div className="accueil-admin carte">
                <Link
                  to="/gestion/cantiques/nouveau"
                  className="bouton bouton--primaire"
                  aria-label="Publier un cantique"
                  title="Publier un cantique"
                >
                  <IconePlus taille={18} />
                </Link>
                <Link
                  to="/gestion/membres"
                  className="bouton bouton--secondaire"
                  aria-label="Gérer les membres"
                  title="Gérer les membres"
                >
                  <IconeMembres taille={18} />
                </Link>
                <Link
                  to="/gestion/categories"
                  className="bouton bouton--secondaire"
                  aria-label="Gérer les catégories"
                  title="Gérer les catégories"
                >
                  <IconeEtiquette taille={18} />
                </Link>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
