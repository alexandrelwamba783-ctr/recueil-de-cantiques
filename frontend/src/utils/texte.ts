import type { CantiqueLocal } from "../types";

/** Minuscules, sans accents ni signes diacritiques, pour la recherche locale. */
export function normaliserTexte(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function texteParoles(cantique: CantiqueLocal): string {
  return cantique.paroles.map((bloc) => bloc.texte).join("\n");
}

export function motsNormalises(texte: string): string[] {
  return normaliserTexte(texte)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/**
 * Recherche locale par mots : chaque terme doit être le début d'un mot du
 * numéro, du titre ou des paroles (insensible aux majuscules et aux accents).
 */
export function correspondRecherche(
  cantique: CantiqueLocal,
  termes: string[],
): boolean {
  if (termes.length === 0) return true;
  const mots = motsNormalises(
    `${cantique.numero} ${cantique.titre} ${cantique.auteur ?? ""} ${texteParoles(cantique)}`,
  );
  return termes.every((terme) => mots.some((mot) => mot.startsWith(terme)));
}

export function decouperTermes(recherche: string): string[] {
  return motsNormalises(recherche);
}

/** Texte prêt à être copié : numéro, titre, auteur et paroles numérotées. */
export function texteCantiquePourCopie(cantique: CantiqueLocal): string {
  const lignes: string[] = [`Cantique n° ${cantique.numero} — ${cantique.titre}`];
  const auteur = (cantique.auteur ?? "").trim();
  if (auteur) lignes.push(`Auteur : ${auteur}`);
  let numeroCouplet = 0;
  for (const bloc of cantique.paroles) {
    if (bloc.type === "refrain") {
      lignes.push("", "Refrain", bloc.texte);
    } else {
      numeroCouplet += 1;
      lignes.push("", `Couplet ${numeroCouplet}`, bloc.texte);
    }
  }
  return lignes.join("\n");
}

export function formaterTaille(octets: number): string {
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${Math.round(octets / 1024)} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}
