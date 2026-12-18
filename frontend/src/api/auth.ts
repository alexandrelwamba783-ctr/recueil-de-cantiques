import type {
  DonneesConnexion,
  DonneesInscription,
  ReponseJetons,
} from "../types";
import { apiJson } from "./client";

export function inscrireApi(donnees: DonneesInscription): Promise<ReponseJetons> {
  return apiJson<ReponseJetons>("/auth/inscription/", {
    method: "POST",
    auth: false,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(donnees),
  });
}

export function connecterApi(donnees: DonneesConnexion): Promise<ReponseJetons> {
  return apiJson<ReponseJetons>("/auth/connexion/", {
    method: "POST",
    auth: false,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(donnees),
  });
}
