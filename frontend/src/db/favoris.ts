import { apiFetch, apiJson, ErreurApi } from "../api/client";
import type { Cantique } from "../types";
import { db } from "./db";

const CLE_ATTENTE = "favoris_en_attente";

type ActionFavori = "ajouter" | "retirer";

interface OperationFavori {
  cantiqueId: number;
  action: ActionFavori;
  date: number;
}

/**
 * File d'attente des modifications de favoris faites hors connexion (ou dont
 * l'envoi a échoué). Elle est rejouée au retour du réseau.
 */
async function lireAttente(): Promise<OperationFavori[]> {
  const meta = await db.meta.get(CLE_ATTENTE);
  if (!meta) return [];
  try {
    const valeur: unknown = JSON.parse(meta.valeur);
    if (!Array.isArray(valeur)) return [];
    return valeur.filter(
      (operation): operation is OperationFavori =>
        Boolean(operation) &&
        typeof operation === "object" &&
        typeof (operation as OperationFavori).cantiqueId === "number" &&
        ((operation as OperationFavori).action === "ajouter" ||
          (operation as OperationFavori).action === "retirer") &&
        typeof (operation as OperationFavori).date === "number",
    );
  } catch {
    return [];
  }
}

async function ecrireAttente(operations: OperationFavori[]): Promise<void> {
  if (operations.length === 0) {
    await db.meta.delete(CLE_ATTENTE);
    return;
  }
  await db.meta.put({ cle: CLE_ATTENTE, valeur: JSON.stringify(operations) });
}

/** Ajoute ou retire un favori localement, puis le met en file d'attente. */
export async function basculerFavori(
  cantiqueId: number,
  ajouter: boolean,
): Promise<void> {
  if (ajouter) {
    await db.favoris.put({ cantiqueId, ajouteLe: Date.now() });
  } else {
    await db.favoris.delete(cantiqueId);
  }

  const operations = (await lireAttente()).filter(
    (operation) => operation.cantiqueId !== cantiqueId,
  );
  operations.push({
    cantiqueId,
    action: ajouter ? "ajouter" : "retirer",
    date: Date.now(),
  });
  await ecrireAttente(operations);
}

/**
 * Envoie les modifications en attente au serveur. En cas d'erreur réseau,
 * l'exception remonte et la file est conservée telle quelle.
 */
export async function envoyerFavorisEnAttente(): Promise<void> {
  const operations = await lireAttente();
  for (const operation of operations) {
    const reponse = await apiFetch(`/favoris/${operation.cantiqueId}/`, {
      method: operation.action === "ajouter" ? "PUT" : "DELETE",
    });

    if (reponse.status !== 404 && !reponse.ok) {
      throw new ErreurApi(
        reponse.status,
        null,
        "La synchronisation des favoris a échoué. Elle sera retentée.",
      );
    }

    // On ne retire que l'opération envoyée : si l'utilisateur a changé d'avis
    // entre-temps, la nouvelle opération reste en file.
    const restantes = (await lireAttente()).filter(
      (restante) =>
        !(
          restante.cantiqueId === operation.cantiqueId &&
          restante.date === operation.date
        ),
    );
    await ecrireAttente(restantes);
  }
}

/**
 * Rejoue les opérations en attente puis aligne la copie locale sur la liste
 * du serveur, sans toucher aux favoris encore en attente.
 */
export async function synchroniserFavoris(): Promise<void> {
  await envoyerFavorisEnAttente();
  const liste = await apiJson<Cantique[]>("/favoris/");
  const idsServeur = new Set(liste.map((cantique) => cantique.id));
  const operations = await lireAttente();
  const enAttente = new Set(operations.map((operation) => operation.cantiqueId));

  await db.transaction("rw", db.favoris, async () => {
    const locaux = await db.favoris.toArray();
    for (const favori of locaux) {
      if (
        !enAttente.has(favori.cantiqueId) &&
        !idsServeur.has(favori.cantiqueId)
      ) {
        await db.favoris.delete(favori.cantiqueId);
      }
    }

    for (const cantiqueId of idsServeur) {
      if (enAttente.has(cantiqueId)) continue;
      const existant = await db.favoris.get(cantiqueId);
      if (!existant) {
        await db.favoris.put({ cantiqueId, ajouteLe: Date.now() });
      }
    }
  });
}
