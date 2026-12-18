import { useMemo } from "react";
import type { CantiqueLocal } from "../types";
import {
  listerCategories,
  nombreDansCategorie,
} from "../utils/categories";

export function FiltresCategories({
  cantiques,
  categorieActive,
  onChoisir,
}: {
  cantiques: CantiqueLocal[];
  categorieActive: string;
  onChoisir: (categorie: string) => void;
}) {
  const categories = useMemo(() => listerCategories(cantiques), [cantiques]);
  const active = categories.includes(categorieActive) ? categorieActive : "";

  if (categories.length === 0) return null;

  return (
    <div
      className="filtres-categories"
      role="group"
      aria-label="Filtrer par catégorie"
    >
      <button
        type="button"
        className="puce"
        aria-pressed={active === ""}
        onClick={() => onChoisir("")}
      >
        Toutes
        <span className="puce__compte">{cantiques.length}</span>
      </button>
      {categories.map((categorie) => (
        <button
          key={categorie}
          type="button"
          className="puce"
          aria-pressed={active === categorie}
          onClick={() => onChoisir(categorie)}
        >
          {categorie}
          <span className="puce__compte">
            {nombreDansCategorie(cantiques, categorie)}
          </span>
        </button>
      ))}
    </div>
  );
}
