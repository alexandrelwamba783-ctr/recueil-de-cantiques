import type { ReactNode } from "react";
import { IconeAlerte, IconeInfo } from "./Icones";

export function Chargement({ message = "Chargement…" }: { message?: string }) {
  return (
    <div className="chargement" role="status" aria-live="polite">
      <span className="rotateur" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

export function EtatVide({
  titre,
  description,
  children,
}: {
  titre: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="etat-vide">
      <span className="etat-vide__icone" aria-hidden="true">
        <IconeInfo taille={28} />
      </span>
      <h2>{titre}</h2>
      {description && <p>{description}</p>}
      {children}
    </div>
  );
}

export function Alerte({
  variante = "erreur",
  children,
  role = "alert",
}: {
  variante?: "erreur" | "avertissement" | "info" | "succes";
  children: ReactNode;
  role?: "alert" | "status";
}) {
  return (
    <div className={`alerte alerte--${variante}`} role={role}>
      <span className="alerte__icone" aria-hidden="true">
        {variante === "erreur" || variante === "avertissement" ? (
          <IconeAlerte taille={18} />
        ) : (
          <IconeInfo taille={18} />
        )}
      </span>
      <div className="alerte__contenu">{children}</div>
    </div>
  );
}
