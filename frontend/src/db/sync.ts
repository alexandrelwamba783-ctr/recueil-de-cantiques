import { apiJson } from "../api/client";
import type { Cantique } from "../types";
import { db } from "./db";

/**
 * Remplace la copie locale des cantiques par la liste complète du serveur.
 * Les audios téléchargés dont le cantique a disparu ou dont le fichier a été
 * remplacé sont effacés, ainsi que les favoris locaux orphelins.
 */
export async function synchroniserCantiques(): Promise<number> {
  const liste = await apiJson<Cantique[]>("/cantiques/");
  const maintenant = Date.now();
  const ids = new Set(liste.map((cantique) => cantique.id));
  const versions = new Map<number, string | null>(
    liste.map((cantique) => [
      cantique.id,
      cantique.a_audio ? cantique.audio_version : null,
    ]),
  );

  await db.transaction(
    "rw",
    [db.cantiques, db.audios, db.favoris, db.meta],
    async () => {
      await db.cantiques.clear();
      await db.cantiques.bulkPut(
        liste.map((cantique) => ({ ...cantique, syncedAt: maintenant })),
      );

      const audios = await db.audios.toArray();
      for (const audio of audios) {
        const version = versions.get(audio.cantiqueId);
        if (!version || version !== audio.version) {
          await db.audios.delete(audio.cantiqueId);
        }
      }

      const favoris = await db.favoris.toArray();
      for (const favori of favoris) {
        if (!ids.has(favori.cantiqueId)) {
          await db.favoris.delete(favori.cantiqueId);
        }
      }

      // Les opérations de favoris en attente visant un cantique supprimé
      // n'ont plus de raison d'être envoyées.
      const attente = await db.meta.get("favoris_en_attente");
      if (attente) {
        try {
          const operations = JSON.parse(attente.valeur) as unknown;
          if (Array.isArray(operations)) {
            const restantes = operations.filter(
              (operation) =>
                Boolean(operation) &&
                typeof operation === "object" &&
                ids.has((operation as { cantiqueId: number }).cantiqueId),
            );
            if (restantes.length === 0) {
              await db.meta.delete("favoris_en_attente");
            } else if (restantes.length !== operations.length) {
              await db.meta.put({
                cle: "favoris_en_attente",
                valeur: JSON.stringify(restantes),
              });
            }
          }
        } catch {
          await db.meta.delete("favoris_en_attente");
        }
      }

      await db.meta.put({ cle: "derniere_sync", valeur: String(maintenant) });
    },
  );

  return liste.length;
}
