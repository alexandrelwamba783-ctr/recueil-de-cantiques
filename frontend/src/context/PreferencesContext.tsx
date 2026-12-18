import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type TailleTexte = "petit" | "moyen" | "grand" | "tres-grand";

export const TAILLES_TEXTE: { valeur: TailleTexte; libelle: string; rem: string }[] = [
  { valeur: "petit", libelle: "Petit", rem: "1.08rem" },
  { valeur: "moyen", libelle: "Moyen", rem: "1.3rem" },
  { valeur: "grand", libelle: "Grand", rem: "1.52rem" },
  { valeur: "tres-grand", libelle: "Très grand", rem: "1.8rem" },
];

const CLE_THEME = "recueil.theme";
const CLE_TAILLE = "recueil.taille-texte";

interface ValeurPreferences {
  themeSombre: boolean;
  basculerTheme: () => void;
  tailleTexte: TailleTexte;
  definirTailleTexte: (taille: TailleTexte) => void;
  agrandirTexte: () => void;
  reduireTexte: () => void;
}

const PreferencesContext = createContext<ValeurPreferences | null>(null);

function themeInitial(): boolean {
  try {
    const stocke = window.localStorage.getItem(CLE_THEME);
    if (stocke === "sombre") return true;
    if (stocke === "clair") return false;
  } catch {
    // stockage indisponible
  }
  return Boolean(
    window.matchMedia?.("(prefers-color-scheme: dark)").matches,
  );
}

function tailleInitiale(): TailleTexte {
  try {
    const stocke = window.localStorage.getItem(CLE_TAILLE);
    if (stocke && TAILLES_TEXTE.some((taille) => taille.valeur === stocke)) {
      return stocke as TailleTexte;
    }
  } catch {
    // stockage indisponible
  }
  return "moyen";
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [themeSombre, setThemeSombre] = useState<boolean>(themeInitial);
  const [tailleTexte, setTailleTexte] = useState<TailleTexte>(tailleInitiale);

  useEffect(() => {
    const racine = document.documentElement;
    racine.dataset.theme = themeSombre ? "dark" : "light";
    racine.style.colorScheme = themeSombre ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", themeSombre ? "#111614" : "#f6f4ef");
    try {
      window.localStorage.setItem(CLE_THEME, themeSombre ? "sombre" : "clair");
    } catch {
      // stockage indisponible
    }
  }, [themeSombre]);

  useEffect(() => {
    const configuration = TAILLES_TEXTE.find(
      (taille) => taille.valeur === tailleTexte,
    );
    document.documentElement.style.setProperty(
      "--taille-paroles",
      configuration?.rem ?? "1.3rem",
    );
    try {
      window.localStorage.setItem(CLE_TAILLE, tailleTexte);
    } catch {
      // stockage indisponible
    }
  }, [tailleTexte]);

  const basculerTheme = useCallback(() => {
    setThemeSombre((valeur) => !valeur);
  }, []);

  const definirTailleTexte = useCallback((taille: TailleTexte) => {
    setTailleTexte(taille);
  }, []);

  const agrandirTexte = useCallback(() => {
    setTailleTexte((actuelle) => {
      const index = TAILLES_TEXTE.findIndex((taille) => taille.valeur === actuelle);
      return TAILLES_TEXTE[Math.min(index + 1, TAILLES_TEXTE.length - 1)].valeur;
    });
  }, []);

  const reduireTexte = useCallback(() => {
    setTailleTexte((actuelle) => {
      const index = TAILLES_TEXTE.findIndex((taille) => taille.valeur === actuelle);
      return TAILLES_TEXTE[Math.max(index - 1, 0)].valeur;
    });
  }, []);

  const valeur = useMemo<ValeurPreferences>(
    () => ({
      themeSombre,
      basculerTheme,
      tailleTexte,
      definirTailleTexte,
      agrandirTexte,
      reduireTexte,
    }),
    [
      themeSombre,
      basculerTheme,
      tailleTexte,
      definirTailleTexte,
      agrandirTexte,
      reduireTexte,
    ],
  );

  return (
    <PreferencesContext.Provider value={valeur}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): ValeurPreferences {
  const contexte = useContext(PreferencesContext);
  if (!contexte) {
    throw new Error("usePreferences doit être utilisé dans PreferencesProvider.");
  }
  return contexte;
}
