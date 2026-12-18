import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { ErreurApi, estErreurSession } from "../api/client";
import {
  enregistrerAudioLocal,
  recupererBlobAudio,
} from "../db/audio";
import { db } from "../db/db";
import { useEnLigne } from "../hooks/useEnLigne";
import type { CantiqueLocal } from "../types";
import {
  estHorsLigne,
  messageErreur,
} from "../utils/erreurs";
import { formaterTaille } from "../utils/texte";
import { Alerte } from "./Etats";
import {
  IconeCasque,
  IconeCheck,
  IconeTelecharger,
} from "./Icones";

type EtatLecture = "chargement" | "pret" | "indisponible" | "erreur";

export function LecteurAudio({ cantique }: { cantique: CantiqueLocal }) {
  const enLigne = useEnLigne();
  const version = cantique.audio_version;
  const audioLocal = useLiveQuery(
    () => db.audios.get(cantique.id),
    [cantique.id],
  );
  const [etat, setEtat] = useState<EtatLecture>("chargement");
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [rechargement, setRechargement] = useState(0);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreurEnregistrement, setErreurEnregistrement] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!version) return;
    let annule = false;
    let urlCreee: string | null = null;

    setEtat("chargement");
    setErreur(null);
    setErreurEnregistrement(null);
    setUrl(null);
    setBlob(null);

    async function charger() {
      try {
        const local = await db.audios.get(cantique.id);
        if (annule) return;
        if (local) {
          if (local.version === version) {
            const adresse = URL.createObjectURL(local.blob);
            urlCreee = adresse;
            setBlob(local.blob);
            setUrl(adresse);
            setEtat("pret");
            return;
          }
          await db.audios.delete(cantique.id);
        }

        if (!navigator.onLine) {
          setEtat("indisponible");
          return;
        }

        const fichier = await recupererBlobAudio(cantique.id);
        if (annule) return;
        const adresse = URL.createObjectURL(fichier);
        urlCreee = adresse;
        setBlob(fichier);
        setUrl(adresse);
        setEtat("pret");
      } catch (probleme) {
        if (annule) return;
        if (estErreurSession(probleme)) return;
        if (probleme instanceof ErreurApi && probleme.status === 404) {
          setErreur(probleme.message);
          setEtat("indisponible");
        } else if (estHorsLigne(probleme)) {
          setEtat("indisponible");
        } else {
          setErreur(messageErreur(probleme));
          setEtat("erreur");
        }
      }
    }

    void charger();

    return () => {
      annule = true;
      if (urlCreee) URL.revokeObjectURL(urlCreee);
    };
  }, [cantique.id, version, rechargement]);

  const estEnregistre = Boolean(audioLocal && audioLocal.version === version);

  async function telecharger() {
    if (!blob || !version || enregistrement) return;
    setEnregistrement(true);
    setErreurEnregistrement(null);
    try {
      await enregistrerAudioLocal(cantique.id, blob, version);
    } catch {
      setErreurEnregistrement(
        "Impossible d'enregistrer l'audio sur cet appareil. Vérifiez l'espace disponible.",
      );
    } finally {
      setEnregistrement(false);
    }
  }

  function reessayer() {
    setRechargement((valeur) => valeur + 1);
  }

  return (
    <section className="carte section-audio" aria-labelledby="titre-audio">
      <h2 className="section-audio__titre" id="titre-audio">
        <IconeCasque taille={20} />
        Écoute
      </h2>

      {etat === "chargement" && (
        <div className="section-audio__chargement" role="status">
          <span className="rotateur rotateur--petit" aria-hidden="true" />
          <span>Chargement de l'audio…</span>
        </div>
      )}

      {etat === "pret" && url && (
        <>
          <audio
            controls
            preload="metadata"
            src={url}
            className="lecteur-audio"
          >
            Votre navigateur ne prend pas en charge la lecture audio.
          </audio>
          {blob && (
            <p className="section-audio__detail">
              Fichier audio · {formaterTaille(blob.size)}
            </p>
          )}

          {estEnregistre ? (
            <p className="section-audio__statut section-audio__statut--ok">
              <IconeCheck taille={18} />
              Disponible hors connexion sur cet appareil
            </p>
          ) : (
            <button
              type="button"
              className="bouton bouton--secondaire bouton--bloc"
              onClick={() => void telecharger()}
              disabled={enregistrement}
              aria-label={
                enregistrement
                  ? "Enregistrement en cours"
                  : "Télécharger l'audio"
              }
              title="Télécharger"
            >
              <IconeTelecharger taille={18} />
            </button>
          )}

          {erreurEnregistrement && (
            <p className="message-erreur-champ">{erreurEnregistrement}</p>
          )}
        </>
      )}

      {etat === "indisponible" && (
        <>
          <Alerte variante="info" role="status">
            {erreur ??
              "Audio non disponible hors connexion. Connectez-vous à Internet pour l'écouter ou le télécharger."}
          </Alerte>
          {enLigne && (
            <button
              type="button"
              className="bouton bouton--secondaire bouton--bloc"
              onClick={reessayer}
            >
              Réessayer
            </button>
          )}
        </>
      )}

      {etat === "erreur" && (
        <>
          <Alerte variante="erreur">
            {erreur ?? "Impossible de charger le fichier audio."}
          </Alerte>
          {enLigne && (
            <button
              type="button"
              className="bouton bouton--secondaire bouton--bloc"
              onClick={reessayer}
            >
              Réessayer
            </button>
          )}
        </>
      )}
    </section>
  );
}
