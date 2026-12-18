const CLE = "recueil.dernier-cantique.v1";

/** Identifiant du dernier cantique consulté sur cet appareil, ou null. */
export function lireDernierCantiqueId(): number | null {
  try {
    const valeur = Number(window.localStorage.getItem(CLE));
    return Number.isInteger(valeur) && valeur > 0 ? valeur : null;
  } catch {
    return null;
  }
}

/** Mémorise le cantique consulté pour le retrouver depuis l'accueil. */
export function enregistrerDernierCantiqueId(id: number): void {
  try {
    window.localStorage.setItem(CLE, String(id));
  } catch {
    // Stockage indisponible : l'historique reste simplement vide.
  }
}

/** Oublie le dernier cantique consulté. */
export function effacerDernierCantiqueId(): void {
  try {
    window.localStorage.removeItem(CLE);
  } catch {
    // Stockage indisponible : rien à effacer.
  }
}
