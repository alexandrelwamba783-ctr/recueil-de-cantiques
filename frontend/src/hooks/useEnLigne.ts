import { useEffect, useState } from "react";

export function useEnLigne(): boolean {
  const [enLigne, setEnLigne] = useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const surConnexion = () => setEnLigne(true);
    const surDeconnexion = () => setEnLigne(false);
    window.addEventListener("online", surConnexion);
    window.addEventListener("offline", surDeconnexion);
    return () => {
      window.removeEventListener("online", surConnexion);
      window.removeEventListener("offline", surDeconnexion);
    };
  }, []);

  return enLigne;
}
