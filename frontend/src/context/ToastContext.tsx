import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { IconeCheck, IconeInfo } from "../components/Icones";

export type VarianteToast = "succes" | "info";

interface ValeurToast {
  notifier: (message: string, variante?: VarianteToast) => void;
}

interface ToastAffiche {
  message: string;
  variante: VarianteToast;
}

const ToastContext = createContext<ValeurToast | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastAffiche | null>(null);
  const minuteur = useRef<number | null>(null);

  const notifier = useCallback(
    (texte: string, variante: VarianteToast = "succes") => {
      setToast({ message: texte, variante });
      if (minuteur.current !== null) {
        window.clearTimeout(minuteur.current);
      }
      minuteur.current = window.setTimeout(() => {
        setToast(null);
        minuteur.current = null;
      }, 3200);
    },
    [],
  );

  const valeur = useMemo<ValeurToast>(() => ({ notifier }), [notifier]);

  return (
    <ToastContext.Provider value={valeur}>
      {children}
      <div className="toast-zone" aria-live="polite" aria-atomic="true">
        {toast && (
          <div
            className={`toast${toast.variante === "info" ? " toast--info" : ""}`}
            role="status"
          >
            {toast.variante === "info" ? (
              <IconeInfo taille={18} />
            ) : (
              <IconeCheck taille={18} />
            )}
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ValeurToast {
  const contexte = useContext(ToastContext);
  if (!contexte) {
    throw new Error("useToast doit être utilisé dans ToastProvider.");
  }
  return contexte;
}
