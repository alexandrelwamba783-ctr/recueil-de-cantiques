import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { CantiqueLocal } from "../types";
import { IconeCasque, IconeChevron } from "./Icones";

export function CarteCantique({
  cantique,
  action,
}: {
  cantique: CantiqueLocal;
  action?: ReactNode;
}) {
  return (
    <li className="ligne-cantique">
      <Link to={`/cantiques/${cantique.id}`} className="carte-cantique">
        <span className="badge-numero" aria-label={`Numéro ${cantique.numero}`}>
          {cantique.numero}
        </span>
        <span className="carte-cantique__corps">
          <span className="carte-cantique__titre">{cantique.titre}</span>
          {cantique.auteur?.trim() && (
            <span className="carte-cantique__auteur">
              Par {cantique.auteur.trim()}
            </span>
          )}
          <span className="carte-cantique__meta">
            {cantique.categorie.trim() && (
              <span className="etiquette">{cantique.categorie.trim()}</span>
            )}
            {cantique.langue.trim() && (
              <span className="etiquette etiquette--discrete">
                {cantique.langue.trim()}
              </span>
            )}
            {cantique.a_audio && (
              <span className="etiquette etiquette--audio">
                <IconeCasque taille={14} />
                Audio
              </span>
            )}
          </span>
        </span>
        <span className="carte-cantique__chevron" aria-hidden="true">
          <IconeChevron taille={18} />
        </span>
      </Link>
      {action && <div className="ligne-cantique__action">{action}</div>}
    </li>
  );
}
