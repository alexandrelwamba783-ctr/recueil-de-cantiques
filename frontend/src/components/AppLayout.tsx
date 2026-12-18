import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import { useEnLigne } from "../hooks/useEnLigne";
import {
  IconeAccueil,
  IconeAlerte,
  IconeLune,
  IconeRecueil,
  IconeLoupe,
  IconeSoleil,
} from "./Icones";

function classeLien(actif: boolean): string {
  return `navigation__lien${actif ? " navigation__lien--actif" : ""}`;
}

function initiales(prenom: string, nom: string): string {
  return `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase();
}

function LiensNavigation() {
  const { pathname } = useLocation();

  return (
    <>
      <NavLink
        to="/"
        end
        className={({ isActive }) => classeLien(isActive)}
        aria-label="Accueil"
        title="Accueil"
      >
        <IconeAccueil taille={24} />
      </NavLink>
      <NavLink
        to="/recherche"
        className={({ isActive }) => classeLien(isActive)}
        aria-label="Recherche"
        title="Recherche"
      >
        <IconeLoupe taille={24} />
      </NavLink>
      <NavLink
        to="/recueil"
        className={({ isActive }) =>
          classeLien(isActive || pathname.startsWith("/cantiques"))
        }
        aria-label="Recueil"
        title="Recueil"
      >
        <IconeRecueil taille={24} />
      </NavLink>
    </>
  );
}

export function AppLayout() {
  const enLigne = useEnLigne();
  const { utilisateur } = useAuth();
  const { pathname } = useLocation();
  const { themeSombre, basculerTheme } = usePreferences();

  const surProfil = pathname.startsWith("/compte");

  return (
    <div className="application">
      <a href="#contenu-principal" className="lien-evitement">
        Aller au contenu
      </a>

      <header className="entete">
        <div className="entete__interieur">
          <NavLink
            to="/"
            className="marque"
            aria-label="Recueil de cantiques, accueil"
          >
            <img
              src="/logo-ete.png"
              alt=""
              className="marque__logo"
              width={38}
              height={38}
            />
            <span className="marque__textes">
              <span className="marque__titre">Recueil de cantiques</span>
              <span className="marque__sous-titre">Chants de l'Évangile</span>
            </span>
          </NavLink>

          <div className="entete__actions">
            <nav
              className="navigation-entete"
              aria-label="Navigation principale"
            >
              <LiensNavigation />
            </nav>

            <button
              type="button"
              className="bouton-icone bouton-icone--entete"
              onClick={basculerTheme}
              aria-label={
                themeSombre
                  ? "Activer le mode clair"
                  : "Activer le mode sombre"
              }
              title={
                themeSombre
                  ? "Activer le mode clair"
                  : "Activer le mode sombre"
              }
            >
              {themeSombre ? (
                <IconeSoleil taille={19} />
              ) : (
                <IconeLune taille={19} />
              )}
            </button>

            {utilisateur && (
              <Link
                to="/compte"
                className={`bouton-profil${surProfil ? " bouton-profil--actif" : ""}`}
                aria-label={`Profil de ${utilisateur.prenom} ${utilisateur.nom}`}
                title="Mon profil"
                aria-current={surProfil ? "page" : undefined}
              >
                <span aria-hidden="true">
                  {initiales(utilisateur.prenom, utilisateur.nom)}
                </span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {!enLigne && (
        <div className="bandeau-hors-ligne" role="status" aria-live="polite">
          <IconeAlerte taille={16} />
          <span>Hors connexion — contenu enregistré sur cet appareil</span>
        </div>
      )}

      <main className="contenu" id="contenu-principal">
        <Outlet />
      </main>

      <nav
        className="navigation navigation--pied"
        aria-label="Navigation principale"
      >
        <div className="navigation__interieur">
          <LiensNavigation />
        </div>
      </nav>
    </div>
  );
}
