import { useLiveQuery } from "dexie-react-hooks";
import { useToast } from "../context/ToastContext";
import { basculerFavori, envoyerFavorisEnAttente } from "../db/favoris";
import { db } from "../db/db";
import { IconeCoeur } from "./Icones";

export function BoutonFavori({
  cantiqueId,
  afficherLibelle = false,
}: {
  cantiqueId: number;
  afficherLibelle?: boolean;
}) {
  const { notifier } = useToast();
  const estFavori = useLiveQuery(
    async () => Boolean(await db.favoris.get(cantiqueId)),
    [cantiqueId],
  );

  async function basculer() {
    const nouveau = !estFavori;
    await basculerFavori(cantiqueId, nouveau);
    notifier(nouveau ? "Ajouté aux favoris" : "Retiré des favoris");
    if (navigator.onLine) {
      void envoyerFavorisEnAttente().catch(() => {
        // L'opération reste en file et sera renvoyée plus tard.
      });
    }
  }

  const libelle = estFavori ? "Retirer des favoris" : "Ajouter aux favoris";

  return (
    <button
      type="button"
      className={`bouton-favori${estFavori ? " bouton-favori--actif" : ""}${
        afficherLibelle ? " bouton-favori--large" : ""
      }`}
      onClick={() => void basculer()}
      aria-pressed={Boolean(estFavori)}
      aria-label={libelle}
      title={libelle}
    >
      <IconeCoeur
        taille={afficherLibelle ? 20 : 22}
        rempli={Boolean(estFavori)}
      />
      {afficherLibelle && <span>{estFavori ? "Retirer" : "Ajouter"}</span>}
    </button>
  );
}
