import type { CantiqueLocal } from "../types";

/** Catégories rencontrées dans le recueil, triées par ordre alphabétique français. */
export function listerCategories(cantiques: CantiqueLocal[]): string[] {
  const ensemble = new Set<string>();
  for (const cantique of cantiques) {
    const valeur = cantique.categorie.trim();
    if (valeur) ensemble.add(valeur);
  }
  return Array.from(ensemble).sort((a, b) => a.localeCompare(b, "fr"));
}

/** Nombre de cantiques rattachés à une catégorie (comparaison sur le libellé exact). */
export function nombreDansCategorie(
  cantiques: CantiqueLocal[],
  categorie: string,
): number {
  return cantiques.filter((cantique) => cantique.categorie.trim() === categorie)
    .length;
}
