import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { PwaGestion } from "./components/PwaGestion";
import { PreferencesProvider } from "./context/PreferencesContext";
import { ToastProvider } from "./context/ToastContext";
import "./styles/global.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PreferencesProvider>
      <ToastProvider>
        <PwaGestion />
        <App />
      </ToastProvider>
    </PreferencesProvider>
  </StrictMode>,
);
