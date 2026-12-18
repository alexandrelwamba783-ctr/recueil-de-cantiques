import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  IconeCantiques,
  IconeChevron,
  IconeCoeur,
  IconeDeconnexion,
  IconeEtiquette,
  IconeLoupe,
  IconeLune,
  IconeMembres,
  IconePlus,
  IconeSoleil,
  IconeTexte,
} from "../components/Icones";
import { useAuth } from "../context/AuthContext";
import { TAILLES_TEXTE, usePreferences } from "../context/PreferencesContext";
import { formaterDate } from "../utils/date";

export function ComptePage() {
  const { utilisateur, estAdmin, deconnecter } = useAuth();
  const {
    themeSombre,
    basculerTheme,
    tailleTexte,
    definirTailleTexte,
  } = usePreferences();
  const naviguer = useNavigate();
  const [deconnexion, setDeconnexion] = useState(false);

  if (!utilisateur) return null;

  const nomComplet = [utilisateur.prenom, utilisateur.nom, utilisateur.postnom]
    .filter(Boolean)
    .join(" ");
  const dateInscription = formaterDate(utilisateur.date_inscription);
  const tailleActuelle =
    TAILLES_TEXTE.find((taille) => taille.valeur === tailleTexte)?.libelle ??
    "Moyen";

  async function seDeconnecter() {
    if (deconnexion) return;
    setDeconnexion(true);
    try {
      await deconnecter();
      naviguer("/connexion", { replace: true });
    } finally {
      setDeconnexion(false);
    }
  }

  return (
    <div className="page-compte">
      <h1 className="titre-page">Profil</h1>

      <section className="carte profil-carte" aria-label="Informations du compte">
        <span className="avatar avatar--profil" aria-hidden="true">
          {utilisateur.prenom.charAt(0).toUpperCase()}
          {utilisateur.nom.charAt(0).toUpperCase()}
        </span>
        <div className="profil-carte__infos">
          <p className="profil-carte__nom">{nomComplet}</p>
          <p className="profil-carte__identifiant">@{utilisateur.identifiant}</p>
          <p className="profil-carte__meta">
            <span
              className={`etiquette ${estAdmin ? "etiquette--admin" : ""}`}
            >
              {estAdmin ? "Administrateur" : "Membre"}
            </span>
            {dateInscription && (
              <span className="profil-carte__depuis">
                Membre depuis le {dateInscription}
              </span>
            )}
          </p>
        </div>
      </section>

      <section className="section-profil" aria-labelledby="profil-espace">
        <h2 className="section-profil__titre" id="profil-espace">
          Mon espace
        </h2>
        <div className="carte liste-profil">
          <Link to="/favoris" className="ligne-profil">
            <span className="ligne-profil__icone" aria-hidden="true">
              <IconeCoeur taille={20} />
            </span>
            <span className="ligne-profil__textes">
              <span className="ligne-profil__titre">Mes favoris</span>
              <span className="ligne-profil__aide">
                Retrouvez les cantiques que vous avez enregistrés
              </span>
            </span>
            <IconeChevron taille={18} />
          </Link>
          <Link to="/recherche" className="ligne-profil">
            <span className="ligne-profil__icone" aria-hidden="true">
              <IconeLoupe taille={20} />
            </span>
            <span className="ligne-profil__textes">
              <span className="ligne-profil__titre">
                Rechercher un cantique
              </span>
              <span className="ligne-profil__aide">
                Par numéro, titre, auteur ou paroles
              </span>
            </span>
            <IconeChevron taille={18} />
          </Link>
          <Link to="/recueil" className="ligne-profil">
            <span className="ligne-profil__icone" aria-hidden="true">
              <IconeCantiques taille={20} />
            </span>
            <span className="ligne-profil__textes">
              <span className="ligne-profil__titre">Parcourir le recueil</span>
              <span className="ligne-profil__aide">
                Tous les cantiques, classés par numéro et par catégorie
              </span>
            </span>
            <IconeChevron taille={18} />
          </Link>
        </div>
      </section>

      <section className="section-profil" aria-labelledby="profil-preferences">
        <h2 className="section-profil__titre" id="profil-preferences">
          Préférences
        </h2>
        <div className="carte liste-profil">
          <button
            type="button"
            role="switch"
            aria-checked={themeSombre}
            className="ligne-profil ligne-profil--bouton"
            onClick={basculerTheme}
          >
            <span className="ligne-profil__icone" aria-hidden="true">
              {themeSombre ? (
                <IconeLune taille={20} />
              ) : (
                <IconeSoleil taille={20} />
              )}
            </span>
            <span className="ligne-profil__textes">
              <span className="ligne-profil__titre">Thème sombre</span>
              <span className="ligne-profil__aide">
                {themeSombre
                  ? "Activé — interface sombre"
                  : "Désactivé — interface claire"}
              </span>
            </span>
            <span
              className={`interrupteur${themeSombre ? " interrupteur--actif" : ""}`}
              aria-hidden="true"
            >
              <span className="interrupteur__curseur" />
            </span>
          </button>

          <div className="ligne-profil ligne-profil--colonne">
            <div className="ligne-profil__entete">
              <span className="ligne-profil__icone" aria-hidden="true">
                <IconeTexte taille={20} />
              </span>
              <span className="ligne-profil__textes">
                <span className="ligne-profil__titre">Taille des paroles</span>
                <span className="ligne-profil__aide" aria-live="polite">
                  Affichage : {tailleActuelle.toLowerCase()}
                </span>
              </span>
            </div>
            <div
              className="segments-taille"
              role="group"
              aria-label="Taille des paroles"
            >
              {TAILLES_TEXTE.map((taille) => (
                <button
                  key={taille.valeur}
                  type="button"
                  className={`segment-taille${
                    tailleTexte === taille.valeur ? " segment-taille--actif" : ""
                  }`}
                  aria-pressed={tailleTexte === taille.valeur}
                  onClick={() => definirTailleTexte(taille.valeur)}
                >
                  {taille.libelle}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {estAdmin && (
        <section className="section-profil" aria-labelledby="profil-administration">
          <h2 className="section-profil__titre" id="profil-administration">
            Administration
          </h2>
          <div className="carte liste-profil">
            <Link to="/gestion/cantiques/nouveau" className="ligne-profil">
              <span className="ligne-profil__icone" aria-hidden="true">
                <IconePlus taille={20} />
              </span>
              <span className="ligne-profil__textes">
                <span className="ligne-profil__titre">Publier un cantique</span>
                <span className="ligne-profil__aide">
                  Ajouter un cantique, ses paroles et son audio
                </span>
              </span>
              <IconeChevron taille={18} />
            </Link>
            <Link to="/gestion/membres" className="ligne-profil">
              <span className="ligne-profil__icone" aria-hidden="true">
                <IconeMembres taille={20} />
              </span>
              <span className="ligne-profil__textes">
                <span className="ligne-profil__titre">Gérer les membres</span>
                <span className="ligne-profil__aide">
                  Consulter les membres et réinitialiser un mot de passe
                </span>
              </span>
              <IconeChevron taille={18} />
            </Link>
            <Link to="/gestion/categories" className="ligne-profil">
              <span className="ligne-profil__icone" aria-hidden="true">
                <IconeEtiquette taille={20} />
              </span>
              <span className="ligne-profil__textes">
                <span className="ligne-profil__titre">Gérer les catégories</span>
                <span className="ligne-profil__aide">
                  Ajouter ou supprimer les catégories du recueil
                </span>
              </span>
              <IconeChevron taille={18} />
            </Link>
          </div>
        </section>
      )}

      <section className="section-profil" aria-labelledby="profil-session">
        <h2 className="section-profil__titre" id="profil-session">
          Session
        </h2>
        <div className="carte liste-profil">
          <button
            type="button"
            className="ligne-profil ligne-profil--bouton ligne-profil--danger"
            onClick={() => void seDeconnecter()}
            disabled={deconnexion}
          >
            <span className="ligne-profil__icone" aria-hidden="true">
              <IconeDeconnexion taille={20} />
            </span>
            <span className="ligne-profil__textes">
              <span className="ligne-profil__titre">
                {deconnexion ? "Déconnexion…" : "Se déconnecter"}
              </span>
              <span className="ligne-profil__aide">
                Efface les jetons et les favoris enregistrés sur cet appareil
              </span>
            </span>
            <IconeChevron taille={18} />
          </button>
        </div>
      </section>

      <p className="profil-pied">
        Recueil de cantiques — Chants de l'Évangile
      </p>
    </div>
  );
}
