import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { CarteCantique } from "../components/CarteCantique";
import { Chargement, EtatVide } from "../components/Etats";
import { BoutonFavori } from "../components/BoutonFavori";
import { db } from "../db/db";

export function FavorisPage() {
  const cantiques = useLiveQuery(() => db.cantiques.orderBy("numero").toArray(), []);
  const favoris = useLiveQuery(() => db.favoris.toArray(), []);

  const resultats = useMemo(() => {
    if (!cantiques || !favoris) return [];
    const ids = new Set(favoris.map((favori) => favori.cantiqueId));
    return cantiques.filter((cantique) => ids.has(cantique.id));
  }, [cantiques, favoris]);

  if (cantiques === undefined || favoris === undefined) {
    return <Chargement message="Chargement des favoris…" />;
  }

  return (
    <div className="page-liste">
      <div className="page-liste__entete">
        <div>
          <h1 className="titre-page">Mes favoris</h1>
          {resultats.length > 0 && (
            <p className="sous-titre-page">
              {resultats.length} cantique{resultats.length > 1 ? "s" : ""}
            </p>
          )}
        </div>
      </div>

      {resultats.length === 0 ? (
        <EtatVide
          titre="Aucun favori pour le moment"
          description="Ouvrez un cantique et appuyez sur le cœur pour le retrouver ici. Vos favoris restent utilisables hors connexion."
        />
      ) : (
        <ul className="liste-cantiques">
          {resultats.map((cantique) => (
            <CarteCantique
              key={cantique.id}
              cantique={cantique}
              action={<BoutonFavori cantiqueId={cantique.id} />}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
