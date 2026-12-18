import { apiFetch, ErreurApi, ErreurReseau } from "../api/client";
import type { AudioLocal } from "../types";
import { db } from "./db";

export async function lireAudioLocal(
  cantiqueId: number,
): Promise<AudioLocal | undefined> {
  return db.audios.get(cantiqueId);
}

export async function enregistrerAudioLocal(
  cantiqueId: number,
  blob: Blob,
  version: string,
): Promise<void> {
  await db.audios.put({
    cantiqueId,
    blob,
    version,
    taille: blob.size,
    enregistreLe: Date.now(),
  });
}

export async function supprimerAudioLocal(cantiqueId: number): Promise<void> {
  await db.audios.delete(cantiqueId);
}

/** Récupère le MP3 avec le jeton d'accès et le renvoie sous forme de Blob. */
export async function recupererBlobAudio(cantiqueId: number): Promise<Blob> {
  let reponse: Response;
  try {
    reponse = await apiFetch(`/cantiques/${cantiqueId}/audio/`);
  } catch (erreur) {
    if (erreur instanceof ErreurReseau) throw erreur;
    throw erreur;
  }
  if (reponse.status === 404) {
    throw new ErreurApi(
      404,
      null,
      "Aucun fichier audio n'est disponible pour ce cantique.",
    );
  }
  if (!reponse.ok) {
    throw new ErreurApi(
      reponse.status,
      null,
      "Impossible de récupérer le fichier audio.",
    );
  }
  return reponse.blob();
}
