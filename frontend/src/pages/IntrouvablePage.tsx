import { Link } from "react-router-dom";
import { EtatVide } from "../components/Etats";

export function IntrouvablePage() {
  return (
    <div className="page-introuvable">
      <EtatVide
        titre="Page introuvable"
        description="La page que vous cherchez n'existe pas ou a été déplacée."
      >
        <Link to="/recueil" className="bouton bouton--primaire">
          Retour au recueil
        </Link>
      </EtatVide>
    </div>
  );
}
