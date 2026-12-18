import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BlocParoles } from "../components/BlocParoles";
import { BoutonFavori } from "../components/BoutonFavori";
import { Chargement, EtatVide } from "../components/Etats";
import {
  IconeCopier,
  IconeModifier,
  IconePartager,
  IconeRetour,
} from "../components/Icones";
import { LecteurAudio } from "../components/LecteurAudio";
import { useAuth } from "../context/AuthContext";
import { TAILLES_TEXTE, usePreferences } from "../context/PreferencesContext";
import { useSync } from "../context/SyncContext";
import { useToast } from "../context/ToastContext";
import { db } from "../db/db";
import { enregistrerDernierCantiqueId } from "../utils/dernierCantique";
import { texteCantiquePourCopie } from "../utils/texte";

export function CantiquePage() {
  const { id } = useParams();
  const identifiant = Number(id);
  const identifiantValide = Number.isInteger(identifiant) && identifiant > 0;
  const { estAdmin } = useAuth();
  const { etat } = useSync();
  const { notifier } = useToast();
  const {
    tailleTexte,
    agrandirTexte,
    reduireTexte,
  } = usePreferences();
  const indexTaille = TAILLES_TEXTE.findIndex((taille) => taille.valeur === tailleTexte);
  const libelleTaille =
    TAILLES_TEXTE[indexTaille]?.libelle.toLowerCase() ?? "moyen";
  const cantique = useLiveQuery(
    () => (identifiantValide ? db.cantiques.get(identifiant) : undefined),
    [identifiant, identifiantValide],
  );
  const enChargementSync = etat === "inattente" || etat === "en_cours";
  const [delaiEcoule, setDelaiEcoule] = useState(false);

  const blocs = useMemo(() => {
    let numeroCouplet = 0;
    return (cantique?.paroles ?? []).map((bloc, index) => {
      if (bloc.type === "refrain") {
        return { bloc, index, numeroCouplet: undefined as number | undefined };
      }
      numeroCouplet += 1;
      return { bloc, index, numeroCouplet };
    });
  }, [cantique]);

  // Retrouvailles à l'accueil : on garde une trace du cantique consulté.
  useEffect(() => {
    if (cantique) enregistrerDernierCantiqueId(cantique.id);
  }, [cantique]);

  useEffect(() => {
    if (cantique) {
      setDelaiEcoule(false);
      return;
    }
    if (enChargementSync) {
      setDelaiEcoule(false);
      return;
    }
    const minuteur = window.setTimeout(() => setDelaiEcoule(true), 150);
    return () => window.clearTimeout(minuteur);
  }, [cantique, enChargementSync]);

  if (!identifiantValide) {
    return (
      <EtatVide titre="Cantique introuvable" description="Ce cantique n'existe pas.">
        <Link to="/recueil" className="bouton bouton--secondaire">
          Retour à la liste
        </Link>
      </EtatVide>
    );
  }

  if (cantique === undefined) {
    if (enChargementSync || !delaiEcoule) {
      return <Chargement message="Chargement du cantique…" />;
    }
    return (
      <EtatVide
        titre="Cantique introuvable"
        description="Ce cantique n'est pas disponible dans la copie enregistrée sur cet appareil. Reconnectez-vous à Internet pour actualiser la liste."
      >
        <Link to="/recueil" className="bouton bouton--secondaire">
          Retour à la liste
        </Link>
      </EtatVide>
    );
  }

  async function copierCantique() {
    if (!cantique) return;
    try {
      if (!navigator.clipboard) {
        throw new Error("Presse-papier indisponible");
      }
      await navigator.clipboard.writeText(texteCantiquePourCopie(cantique));
      notifier("Cantique copié dans le presse-papier");
    } catch {
      notifier("Copie impossible sur cet appareil", "info");
    }
  }

  async function partagerCantique() {
    if (!cantique) return;
    const texte = texteCantiquePourCopie(cantique);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Cantique n° ${cantique.numero} — ${cantique.titre}`,
          text: texte,
        });
        return;
      } catch (erreur) {
        // Annulation par l'utilisateur : rien à signaler.
        if (erreur instanceof DOMException && erreur.name === "AbortError") {
          return;
        }
      }
    }
    // Sans partage natif, on retombe sur la copie du texte.
    await copierCantique();
  }

  return (
    <article className="page-cantique">
      <Link
        to="/recueil"
        className="lien-retour"
        aria-label="Retour aux cantiques"
        title="Retour aux cantiques"
      >
        <IconeRetour taille={18} />
      </Link>

      <header className="entete-cantique">
        <div className="entete-cantique__haut">
          <p className="entete-cantique__numero">Cantique n° {cantique.numero}</p>
          <div className="entete-cantique__actions">
            <BoutonFavori cantiqueId={cantique.id} />
            <button
              type="button"
              className="bouton-icone"
              onClick={() => void copierCantique()}
              aria-label="Copier le cantique"
              title="Copier le cantique"
            >
              <IconeCopier taille={18} />
            </button>
            <button
              type="button"
              className="bouton-icone"
              onClick={() => void partagerCantique()}
              aria-label="Partager le cantique"
              title="Partager le cantique"
            >
              <IconePartager taille={18} />
            </button>
            {estAdmin && (
              <Link
                to={`/gestion/cantiques/${cantique.id}/modifier`}
                className="bouton-icone"
                aria-label="Modifier ce cantique"
                title="Modifier ce cantique"
              >
                <IconeModifier taille={18} />
              </Link>
            )}
          </div>
        </div>
        <h1 className="entete-cantique__titre">{cantique.titre}</h1>
        {cantique.auteur?.trim() && (
          <p className="entete-cantique__auteur">Par {cantique.auteur.trim()}</p>
        )}
        {(cantique.categorie.trim() || cantique.langue.trim()) && (
          <p className="entete-cantique__meta">
            {cantique.categorie.trim() && (
              <span className="etiquette">{cantique.categorie.trim()}</span>
            )}
            {cantique.langue.trim() && (
              <span className="etiquette etiquette--discrete">
                {cantique.langue.trim()}
              </span>
            )}
          </p>
        )}
      </header>

      {cantique.a_audio && cantique.audio_version && (
        <LecteurAudio cantique={cantique} />
      )}

      <div className="reglages-paroles" role="group" aria-label="Taille du texte des paroles">
        <span className="reglages-paroles__libelle">Taille du texte</span>
        <div className="reglages-paroles__boutons">
          <button
            type="button"
            className="bouton-taille"
            onClick={reduireTexte}
            disabled={indexTaille <= 0}
            aria-label="Réduire la taille du texte"
            title="Réduire la taille du texte"
          >
            A−
          </button>
          <span className="reglages-paroles__valeur" aria-live="polite">
            {libelleTaille}
          </span>
          <button
            type="button"
            className="bouton-taille"
            onClick={agrandirTexte}
            disabled={indexTaille >= TAILLES_TEXTE.length - 1}
            aria-label="Agrandir la taille du texte"
            title="Agrandir la taille du texte"
          >
            A+
          </button>
        </div>
      </div>

      <section className="paroles" aria-label="Paroles du cantique">
        {blocs.map(({ bloc, index, numeroCouplet }) => (
          <BlocParoles key={index} bloc={bloc} numeroCouplet={numeroCouplet} />
        ))}
      </section>
    </article>
  );
}
