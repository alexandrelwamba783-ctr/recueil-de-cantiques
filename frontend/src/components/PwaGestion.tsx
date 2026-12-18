import { useEffect } from "react";
import { registerSW } from "virtual:pwa-register";
import { useToast } from "../context/ToastContext";

/**
 * Enregistre le service worker généré par vite-plugin-pwa et prévient
 * l'utilisateur dès que l'application est utilisable hors connexion.
 */
export function PwaGestion() {
  const { notifier } = useToast();

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    registerSW({
      immediate: true,
      onOfflineReady() {
        notifier("Application prête à fonctionner hors connexion.", "info");
      },
      onRegisterError(erreur) {
        console.warn("Service worker non enregistré :", erreur);
      },
    });
  }, [notifier]);

  return null;
}
