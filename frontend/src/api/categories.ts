import type { CategorieServeur } from "../types";
import { apiJson } from "./client";

export function listerCategoriesApi(): Promise<CategorieServeur[]> {
  return apiJson<CategorieServeur[]>("/categories/");
}

export function ajouterCategorieApi(nom: string): Promise<CategorieServeur> {
  return apiJson<CategorieServeur>("/categories/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nom }),
  });
}

export function supprimerCategorieApi(id: number): Promise<void> {
  return apiJson<void>(`/categories/${id}/`, { method: "DELETE" });
}
