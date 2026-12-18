import { ErreurApi, ErreurReseau, estErreurReseau } from "../api/client";

/** Extrait le premier message lisible d'une valeur d'erreur DRF. */
export function premiereErreur(valeur: unknown): string | null {
  if (typeof valeur === "string") {
    return valeur.trim() ? valeur : null;
  }
  if (Array.isArray(valeur)) {
    for (const element of valeur) {
      const message = premiereErreur(element);
      if (message) return message;
    }
    return null;
  }
  if (valeur && typeof valeur === "object") {
    for (const element of Object.values(valeur as Record<string, unknown>)) {
      const message = premiereErreur(element);
      if (message) return message;
    }
  }
  return null;
}

export function erreursParChamp(donnees: unknown): Record<string, string> {
  const resultat: Record<string, string> = {};
  if (!donnees || typeof donnees !== "object" || Array.isArray(donnees)) {
    return resultat;
  }
  for (const [cle, valeur] of Object.entries(donnees as Record<string, unknown>)) {
    if (cle === "code") continue;
    const message =
      typeof valeur === "string"
        ? valeur
        : premiereErreur(valeur);
    if (message) resultat[cle] = message;
  }
  return resultat;
}

export function messageDepuisDonnees(donnees: unknown, status: number): string {
  if (status === 429) {
    return "Trop de tentatives. Veuillez réessayer dans quelques instants.";
  }
  if (donnees && typeof donnees === "object" && !Array.isArray(donnees)) {
    const objet = donnees as Record<string, unknown>;
    if (typeof objet.detail === "string") return objet.detail;
    const message = premiereErreur(donnees);
    if (message) return message;
  }
  if (status >= 500) {
    return "Une erreur est survenue sur le serveur. Veuillez réessayer plus tard.";
  }
  return "La requête a échoué. Veuillez réessayer.";
}

export function messageErreur(erreur: unknown): string {
  if (estErreurReseau(erreur)) return erreur.message;
  if (erreur instanceof ErreurApi) return erreur.message;
  if (erreur instanceof Error && erreur.message) return erreur.message;
  return "Une erreur inattendue est survenue.";
}

export function estHorsLigne(erreur: unknown): boolean {
  return erreur instanceof ErreurReseau || !navigator.onLine;
}

export const MESSAGE_INSCRIPTION_HORS_LIGNE =
  "Inscription impossible sans connexion Internet. Reconnectez-vous au réseau puis réessayez.";

export const MESSAGE_CONNEXION_HORS_LIGNE =
  "Connexion impossible sans connexion Internet. Reconnectez-vous au réseau puis réessayez.";

export const MESSAGE_GESTION_HORS_LIGNE =
  "La gestion nécessite une connexion Internet. Reconnectez-vous au réseau puis réessayez.";
