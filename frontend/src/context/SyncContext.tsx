import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { estErreurSession } from "../api/client";
import { synchroniserFavoris } from "../db/favoris";
import { synchroniserCantiques } from "../db/sync";
import { useEnLigne } from "../hooks/useEnLigne";
import { messageErreur } from "../utils/erreurs";
import { useAuth } from "./AuthContext";

export type EtatSync = "inattente" | "en_cours" | "ok" | "erreur";

interface ValeurSync {
  etat: EtatSync;
  erreur: string | null;
  nombre: number | null;
  relancer: () => Promise<void>;
}

const SyncContext = createContext<ValeurSync | null>(null);

export function SyncProvider({ children }: { children: ReactNode }) {
  const { utilisateur } = useAuth();
  const enLigne = useEnLigne();
  const [etat, setEtat] = useState<EtatSync>("inattente");
  const [erreur, setErreur] = useState<string | null>(null);
  const [nombre, setNombre] = useState<number | null>(null);
  const enCours = useRef(false);

  const relancer = useCallback(async () => {
    if (!utilisateur || !navigator.onLine || enCours.current) return;
    enCours.current = true;
    setEtat("en_cours");
    setErreur(null);
    try {
      const total = await synchroniserCantiques();
      setNombre(total);
      await synchroniserFavoris();
      setEtat("ok");
    } catch (probleme) {
      if (estErreurSession(probleme)) {
        setEtat("inattente");
        return;
      }
      setEtat("erreur");
      setErreur(messageErreur(probleme));
    } finally {
      enCours.current = false;
    }
  }, [utilisateur]);

  useEffect(() => {
    if (utilisateur && enLigne) {
      void relancer();
    }
  }, [utilisateur, enLigne, relancer]);

  const valeur = useMemo<ValeurSync>(
    () => ({ etat, erreur, nombre, relancer }),
    [etat, erreur, nombre, relancer],
  );

  return <SyncContext.Provider value={valeur}>{children}</SyncContext.Provider>;
}

export function useSync(): ValeurSync {
  const contexte = useContext(SyncContext);
  if (!contexte) {
    throw new Error("useSync doit être utilisé dans SyncProvider.");
  }
  return contexte;
}
