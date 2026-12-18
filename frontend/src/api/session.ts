import type { Jetons, Utilisateur } from "../types";

const CLE_JETONS = "recueil.jetons.v1";
const CLE_UTILISATEUR = "recueil.utilisateur.v1";

export const EVENEMENT_SESSION_EXPIREE = "recueil:session-expiree";

function lireJson<T>(cle: string): T | null {
  try {
    const brut = window.localStorage.getItem(cle);
    return brut ? (JSON.parse(brut) as T) : null;
  } catch {
    return null;
  }
}

export function lireJetons(): Jetons | null {
  return lireJson<Jetons>(CLE_JETONS);
}

export function lireUtilisateur(): Utilisateur | null {
  return lireJson<Utilisateur>(CLE_UTILISATEUR);
}

export function enregistrerJetons(jetons: Jetons): void {
  window.localStorage.setItem(CLE_JETONS, JSON.stringify(jetons));
}

export function enregistrerSession(jetons: Jetons, utilisateur: Utilisateur): void {
  enregistrerJetons(jetons);
  window.localStorage.setItem(CLE_UTILISATEUR, JSON.stringify(utilisateur));
}

export function effacerSession(): void {
  window.localStorage.removeItem(CLE_JETONS);
  window.localStorage.removeItem(CLE_UTILISATEUR);
}

export function signalerSessionExpiree(): void {
  window.dispatchEvent(new Event(EVENEMENT_SESSION_EXPIREE));
}
