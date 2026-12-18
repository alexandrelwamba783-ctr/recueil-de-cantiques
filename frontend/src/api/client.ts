import { messageDepuisDonnees } from "../utils/erreurs";
import {
  effacerSession,
  enregistrerJetons,
  lireJetons,
  signalerSessionExpiree,
} from "./session";
import type { Jetons } from "../types";

export class ErreurApi extends Error {
  status: number;
  donnees: unknown;

  constructor(status: number, donnees: unknown, message: string) {
    super(message);
    this.name = "ErreurApi";
    this.status = status;
    this.donnees = donnees;
  }
}

export class ErreurReseau extends Error {
  constructor() {
    super("Impossible de joindre le serveur. Vérifiez votre connexion Internet.");
    this.name = "ErreurReseau";
  }
}

let promesseRafraichissement: Promise<string> | null = null;

async function rafraichirJeton(): Promise<string> {
  const jetons = lireJetons();
  if (!jetons?.refresh) {
    throw new ErreurApi(401, null, "Session expirée. Veuillez vous reconnecter.");
  }
  if (!promesseRafraichissement) {
    promesseRafraichissement = (async () => {
      let reponse: Response;
      try {
        reponse = await fetch("/api/auth/rafraichir/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh: jetons.refresh }),
        });
      } catch {
        throw new ErreurReseau();
      }
      if (!reponse.ok) {
        if (reponse.status === 401 || reponse.status === 403) {
          effacerSession();
          signalerSessionExpiree();
        }
        throw new ErreurApi(
          reponse.status,
          null,
          "Session expirée. Veuillez vous reconnecter.",
        );
      }
      const donnees = (await reponse.json()) as { access: string };
      const nouveaux: Jetons = { access: donnees.access, refresh: jetons.refresh };
      enregistrerJetons(nouveaux);
      return donnees.access;
    })().finally(() => {
      promesseRafraichissement = null;
    });
  }
  return promesseRafraichissement;
}

interface OptionsRequete extends RequestInit {
  auth?: boolean;
}

export async function apiFetch(
  chemin: string,
  options: OptionsRequete = {},
  reessai = true,
): Promise<Response> {
  const { auth = true, headers, ...reste } = options;
  const entetes = new Headers(headers);
  if (auth) {
    const jetons = lireJetons();
    if (jetons?.access) {
      entetes.set("Authorization", `Bearer ${jetons.access}`);
    }
  }

  let reponse: Response;
  try {
    reponse = await fetch(`/api${chemin}`, { ...reste, headers: entetes });
  } catch {
    throw new ErreurReseau();
  }

  if (reponse.status === 401 && auth && reessai) {
    const jetons = lireJetons();
    if (jetons?.refresh) {
      try {
        await rafraichirJeton();
      } catch (erreur) {
        if (erreur instanceof ErreurReseau) throw erreur;
        throw new ErreurApi(
          401,
          null,
          "Session expirée. Veuillez vous reconnecter.",
        );
      }
      return apiFetch(chemin, { ...options, auth: true }, false);
    }
  }

  return reponse;
}

export async function apiJson<T>(
  chemin: string,
  options: OptionsRequete = {},
): Promise<T> {
  const reponse = await apiFetch(chemin, options);
  if (!reponse.ok) {
    let donnees: unknown = null;
    try {
      donnees = await reponse.json();
    } catch {
      donnees = null;
    }
    throw new ErreurApi(
      reponse.status,
      donnees,
      messageDepuisDonnees(donnees, reponse.status),
    );
  }
  if (reponse.status === 204) {
    return undefined as T;
  }
  return (await reponse.json()) as T;
}

export function estErreurReseau(erreur: unknown): erreur is ErreurReseau {
  return erreur instanceof ErreurReseau;
}

export function estErreurSession(erreur: unknown): boolean {
  return erreur instanceof ErreurApi && erreur.status === 401;
}
