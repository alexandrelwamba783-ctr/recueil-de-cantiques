import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { connecterApi, inscrireApi } from "../api/auth";
import {
  effacerSession,
  enregistrerSession,
  EVENEMENT_SESSION_EXPIREE,
  lireUtilisateur,
} from "../api/session";
import { db } from "../db/db";
import type {
  DonneesConnexion,
  DonneesInscription,
  Utilisateur,
} from "../types";

interface ValeurAuth {
  utilisateur: Utilisateur | null;
  estAdmin: boolean;
  inscrire: (donnees: DonneesInscription) => Promise<Utilisateur>;
  connecter: (donnees: DonneesConnexion) => Promise<Utilisateur>;
  deconnecter: () => Promise<void>;
}

const AuthContext = createContext<ValeurAuth | null>(null);

async function effacerFavorisLocaux(): Promise<void> {
  try {
    await db.favoris.clear();
    await db.meta.delete("favoris_en_attente");
  } catch {
    // IndexedDB indisponible : la déconnexion reste effective.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(() =>
    lireUtilisateur(),
  );

  useEffect(() => {
    const surExpiration = () => {
      setUtilisateur(null);
      void effacerFavorisLocaux();
    };
    window.addEventListener(EVENEMENT_SESSION_EXPIREE, surExpiration);
    return () =>
      window.removeEventListener(EVENEMENT_SESSION_EXPIREE, surExpiration);
  }, []);

  const inscrire = useCallback(async (donnees: DonneesInscription) => {
    const reponse = await inscrireApi(donnees);
    enregistrerSession(
      { access: reponse.access, refresh: reponse.refresh },
      reponse.utilisateur,
    );
    setUtilisateur(reponse.utilisateur);
    return reponse.utilisateur;
  }, []);

  const connecter = useCallback(async (donnees: DonneesConnexion) => {
    const reponse = await connecterApi(donnees);
    enregistrerSession(
      { access: reponse.access, refresh: reponse.refresh },
      reponse.utilisateur,
    );
    setUtilisateur(reponse.utilisateur);
    return reponse.utilisateur;
  }, []);

  const deconnecter = useCallback(async () => {
    effacerSession();
    setUtilisateur(null);
    await effacerFavorisLocaux();
  }, []);

  const valeur = useMemo<ValeurAuth>(
    () => ({
      utilisateur,
      estAdmin: utilisateur?.role === "admin",
      inscrire,
      connecter,
      deconnecter,
    }),
    [utilisateur, inscrire, connecter, deconnecter],
  );

  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>;
}

export function useAuth(): ValeurAuth {
  const contexte = useContext(AuthContext);
  if (!contexte) {
    throw new Error("useAuth doit être utilisé dans AuthProvider.");
  }
  return contexte;
}
