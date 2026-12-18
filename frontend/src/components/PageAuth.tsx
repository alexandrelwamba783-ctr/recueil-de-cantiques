import type { ReactNode } from "react";

export function PageAuth({
  titre,
  sousTitre,
  children,
}: {
  titre: string;
  sousTitre: string;
  children: ReactNode;
}) {
  return (
    <div className="page-auth">
      <div className="page-auth__entete">
        <img
          src="/logo-ete.png"
          alt="Église des Témoins de l'Évangile Éternel"
          className="page-auth__logo"
          width={72}
          height={72}
        />
        <p className="page-auth__surtitre">Chants de l'Évangile</p>
        <h1 className="page-auth__titre">Recueil de cantiques</h1>
      </div>
      <div className="carte carte--auth">
        <h2 className="carte__titre">{titre}</h2>
        <p className="carte__sous-titre">{sousTitre}</p>
        {children}
      </div>
    </div>
  );
}
