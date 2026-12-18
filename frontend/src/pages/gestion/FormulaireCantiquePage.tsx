import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { listerCategoriesApi } from "../../api/categories";
import { apiFetch, ErreurApi } from "../../api/client";
import { Alerte, Chargement, EtatVide } from "../../components/Etats";
import {
  IconeFlecheBas,
  IconeFlecheHaut,
  IconePoubelle,
  IconeRetour,
  IconePlus,
} from "../../components/Icones";
import { useSync } from "../../context/SyncContext";
import { useToast } from "../../context/ToastContext";
import { synchroniserFavoris } from "../../db/favoris";
import { db } from "../../db/db";
import { synchroniserCantiques } from "../../db/sync";
import { useEnLigne } from "../../hooks/useEnLigne";
import { listerCategories } from "../../utils/categories";
import type { Cantique, TypeBloc } from "../../types";
import {
  erreursParChamp,
  estHorsLigne,
  MESSAGE_GESTION_HORS_LIGNE,
  messageErreur,
} from "../../utils/erreurs";

const TAILLE_MAX_AUDIO = 10 * 1024 * 1024;

interface BlocEdite {
  type: TypeBloc;
  texte: string;
}

export function FormulaireCantiquePage() {
  const { id } = useParams();
  const enEdition = id !== undefined;
  const identifiant = Number(id);
  const identifiantValide = !enEdition || (Number.isInteger(identifiant) && identifiant > 0);
  const enLigne = useEnLigne();
  const naviguer = useNavigate();
  const { etat } = useSync();
  const { notifier } = useToast();

  const cantique = useLiveQuery(
    () => (identifiantValide && enEdition ? db.cantiques.get(identifiant) : undefined),
    [identifiant, identifiantValide, enEdition],
  );

  const [numero, setNumero] = useState("");
  const [titre, setTitre] = useState("");
  const [auteur, setAuteur] = useState("");
  const [categorie, setCategorie] = useState("");
  const [langue, setLangue] = useState("");
  const [blocs, setBlocs] = useState<BlocEdite[]>([{ type: "couplet", texte: "" }]);
  const [fichier, setFichier] = useState<File | null>(null);
  const [initialise, setInitialise] = useState(false);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [suppression, setSuppression] = useState(false);
  const [categoriesServeur, setCategoriesServeur] = useState<string[]>([]);
  const tousCantiquesLocaux = useLiveQuery(() => db.cantiques.toArray(), []);

  // Catégories proposées : celles de l'administration + celles déjà utilisées.
  const categoriesProposees = useMemo(() => {
    const ensemble = new Set<string>(categoriesServeur);
    for (const nom of listerCategories(tousCantiquesLocaux ?? [])) {
      ensemble.add(nom);
    }
    return Array.from(ensemble).sort((a, b) => a.localeCompare(b, "fr"));
  }, [categoriesServeur, tousCantiquesLocaux]);

  useEffect(() => {
    if (!enLigne) return;
    let annule = false;
    listerCategoriesApi()
      .then((liste) => {
        if (!annule) setCategoriesServeur(liste.map((c) => c.nom));
      })
      .catch(() => {
        // Hors ligne ou indisponible : les catégories locales suffisent.
      });
    return () => {
      annule = true;
    };
  }, [enLigne]);

  useEffect(() => {
    if (!enEdition || !cantique || initialise) return;
    setNumero(String(cantique.numero));
    setTitre(cantique.titre);
    setAuteur(cantique.auteur ?? "");
    setCategorie(cantique.categorie);
    setLangue(cantique.langue);
    setBlocs(cantique.paroles.map((bloc) => ({ ...bloc })));
    setInitialise(true);
  }, [enEdition, cantique, initialise]);

  if (!identifiantValide) {
    return (
      <EtatVide titre="Cantique introuvable" description="Ce cantique n'existe pas.">
        <Link to="/recueil" className="bouton bouton--secondaire">
          Retour à la liste
        </Link>
      </EtatVide>
    );
  }

  if (enEdition && (cantique === undefined || !initialise)) {
    const enChargement = etat === "inattente" || etat === "en_cours";
    if (enChargement) {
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

  function effacerErreur(champ: string) {
    setErreurs((actuelles) => {
      if (!(champ in actuelles)) return actuelles;
      const copie = { ...actuelles };
      delete copie[champ];
      return copie;
    });
  }

  function ajouterBloc(type: TypeBloc) {
    setBlocs((actuels) => [...actuels, { type, texte: "" }]);
    effacerErreur("paroles");
  }

  function modifierBloc(index: number, modification: Partial<BlocEdite>) {
    setBlocs((actuels) =>
      actuels.map((bloc, i) => (i === index ? { ...bloc, ...modification } : bloc)),
    );
    effacerErreur("paroles");
  }

  function supprimerBloc(index: number) {
    setBlocs((actuels) => actuels.filter((_, i) => i !== index));
  }

  function deplacerBloc(index: number, direction: -1 | 1) {
    const cible = index + direction;
    setBlocs((actuels) => {
      if (cible < 0 || cible >= actuels.length) return actuels;
      const copie = [...actuels];
      [copie[index], copie[cible]] = [copie[cible], copie[index]];
      return copie;
    });
  }

  function valider(): Record<string, string> {
    const resultat: Record<string, string> = {};
    const valeurNumero = Number(numero);
    if (!Number.isInteger(valeurNumero) || valeurNumero < 1) {
      resultat.numero = "Le numéro doit être un entier positif.";
    }
    if (!titre.trim()) {
      resultat.titre = "Le titre est obligatoire.";
    }
    if (!blocs.some((bloc) => bloc.texte.trim() !== "")) {
      resultat.paroles = "Ajoutez au moins un couplet ou un refrain avec son texte.";
    }
    if (fichier) {
      if (!fichier.name.toLowerCase().endsWith(".mp3")) {
        resultat.audio = "Le fichier audio doit être au format MP3.";
      } else if (fichier.size > TAILLE_MAX_AUDIO) {
        resultat.audio = "Le fichier audio dépasse la taille maximale de 10 Mo.";
      }
    }
    return resultat;
  }

  async function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    setErreurGenerale(null);

    if (!enLigne) {
      setErreurGenerale(MESSAGE_GESTION_HORS_LIGNE);
      return;
    }

    const erreursChamps = valider();
    setErreurs(erreursChamps);
    if (Object.keys(erreursChamps).length > 0) {
      setErreurGenerale("Veuillez corriger les champs indiqués.");
      return;
    }

    const donnees = new FormData();
    donnees.append("numero", String(Number(numero)));
    donnees.append("titre", titre.trim());
    donnees.append("auteur", auteur.trim());
    donnees.append("categorie", categorie.trim());
    donnees.append("langue", langue.trim());
    donnees.append(
      "paroles",
      JSON.stringify(
        blocs
          .filter((bloc) => bloc.texte.trim() !== "")
          .map((bloc) => ({ type: bloc.type, texte: bloc.texte.trim() })),
      ),
    );
    if (fichier) donnees.append("audio", fichier);

    setEnvoi(true);
    try {
      const reponse = await apiFetch(
        enEdition ? `/cantiques/${identifiant}/` : "/cantiques/",
        { method: enEdition ? "PATCH" : "POST", body: donnees },
      );
      if (!reponse.ok) {
        let contenu: unknown = null;
        try {
          contenu = await reponse.json();
        } catch {
          contenu = null;
        }
        const champs = erreursParChamp(contenu);
        setErreurs(champs);
        const general =
          contenu && typeof contenu === "object" && !Array.isArray(contenu)
            ? ((contenu as Record<string, unknown>).detail as string | undefined)
            : undefined;
        setErreurGenerale(
          general ??
            (Object.keys(champs).length === 0
              ? `Enregistrement impossible (code ${reponse.status}).`
              : "Veuillez corriger les champs indiqués."),
        );
        return;
      }

      const resultat = (await reponse.json()) as Cantique;
      try {
        await synchroniserCantiques();
        await synchroniserFavoris();
      } catch {
        // Le cantique est enregistré sur le serveur : il apparaîtra à la
        // prochaine synchronisation.
      }
      notifier(
        enEdition ? "Modifications enregistrées" : "Cantique publié",
      );
      naviguer(`/cantiques/${resultat.id}`, { replace: true });
    } catch (probleme) {
      if (estHorsLigne(probleme)) {
        setErreurGenerale(MESSAGE_GESTION_HORS_LIGNE);
      } else {
        setErreurGenerale(messageErreur(probleme));
      }
    } finally {
      setEnvoi(false);
    }
  }

  async function supprimer() {
    if (!enEdition || suppression) return;
    if (!enLigne) {
      setErreurGenerale(MESSAGE_GESTION_HORS_LIGNE);
      return;
    }
    const confirmation = window.confirm(
      `Supprimer définitivement le cantique n° ${cantique?.numero} « ${cantique?.titre} » ?\n\nCette action est irréversible.`,
    );
    if (!confirmation) return;

    setSuppression(true);
    setErreurGenerale(null);
    try {
      const reponse = await apiFetch(`/cantiques/${identifiant}/`, {
        method: "DELETE",
      });
      if (!reponse.ok && reponse.status !== 404) {
        throw new ErreurApi(
          reponse.status,
          null,
          "La suppression du cantique a échoué. Veuillez réessayer.",
        );
      }
      try {
        await synchroniserCantiques();
        await synchroniserFavoris();
      } catch {
        // La synchronisation se refera à la prochaine ouverture.
      }
      notifier("Cantique supprimé");
      naviguer("/recueil", { replace: true });
    } catch (probleme) {
      if (estHorsLigne(probleme)) {
        setErreurGenerale(MESSAGE_GESTION_HORS_LIGNE);
      } else {
        setErreurGenerale(messageErreur(probleme));
      }
    } finally {
      setSuppression(false);
    }
  }

  let numeroCouplet = 0;
  const numerosBlocs = blocs.map((bloc) => {
    if (bloc.type === "refrain") return null;
    numeroCouplet += 1;
    return numeroCouplet;
  });

  return (
    <div className="page-formulaire">
      <Link
        to={enEdition ? `/cantiques/${identifiant}` : "/recueil"}
        className="lien-retour"
        aria-label={enEdition ? "Retour au cantique" : "Retour aux cantiques"}
        title={enEdition ? "Retour au cantique" : "Retour aux cantiques"}
      >
        <IconeRetour taille={18} />
      </Link>

      <h1 className="titre-page">
        {enEdition ? "Modifier le cantique" : "Nouveau cantique"}
      </h1>

      {!enLigne && (
        <Alerte variante="avertissement" role="status">
          Vous êtes hors connexion. La publication et la modification des
          cantiques nécessitent une connexion Internet.
        </Alerte>
      )}
      {erreurGenerale && <Alerte variante="erreur">{erreurGenerale}</Alerte>}

      <form className="carte formulaire-cantique" onSubmit={soumettre} noValidate>
        <fieldset disabled={envoi || suppression}>
          <div className="champ">
            <label htmlFor="cantique-numero">Numéro</label>
            <input
              id="cantique-numero"
              name="numero"
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              required
              value={numero}
              onChange={(e) => {
                setNumero(e.target.value);
                effacerErreur("numero");
              }}
              aria-invalid={Boolean(erreurs.numero)}
              aria-describedby={erreurs.numero ? "erreur-numero" : undefined}
            />
            {erreurs.numero && (
              <p className="message-erreur-champ" id="erreur-numero">
                {erreurs.numero}
              </p>
            )}
          </div>

          <div className="champ">
            <label htmlFor="cantique-titre">Titre</label>
            <input
              id="cantique-titre"
              name="titre"
              type="text"
              required
              value={titre}
              onChange={(e) => {
                setTitre(e.target.value);
                effacerErreur("titre");
              }}
              aria-invalid={Boolean(erreurs.titre)}
              aria-describedby={erreurs.titre ? "erreur-titre" : undefined}
            />
            {erreurs.titre && (
              <p className="message-erreur-champ" id="erreur-titre">
                {erreurs.titre}
              </p>
            )}
          </div>

          <div className="champ">
            <label htmlFor="cantique-auteur">
              Auteur{" "}
              <span className="champ__facultatif">(facultatif)</span>
            </label>
            <input
              id="cantique-auteur"
              name="auteur"
              type="text"
              value={auteur}
              onChange={(e) => {
                setAuteur(e.target.value);
                effacerErreur("auteur");
              }}
              aria-invalid={Boolean(erreurs.auteur)}
            />
            {erreurs.auteur && (
              <p className="message-erreur-champ">{erreurs.auteur}</p>
            )}
          </div>

          <div className="champs-double">
            <div className="champ">
              <label htmlFor="cantique-categorie">Catégorie</label>
              <input
                id="cantique-categorie"
                name="categorie"
                type="text"
                list="categories-proposees"
                value={categorie}
                onChange={(e) => {
                  setCategorie(e.target.value);
                  effacerErreur("categorie");
                }}
                aria-invalid={Boolean(erreurs.categorie)}
              />
              <datalist id="categories-proposees">
                {categoriesProposees.map((nom) => (
                  <option key={nom} value={nom} />
                ))}
              </datalist>
              {erreurs.categorie && (
                <p className="message-erreur-champ">{erreurs.categorie}</p>
              )}
            </div>

            <div className="champ">
              <label htmlFor="cantique-langue">Langue</label>
              <input
                id="cantique-langue"
                name="langue"
                type="text"
                value={langue}
                onChange={(e) => {
                  setLangue(e.target.value);
                  effacerErreur("langue");
                }}
                aria-invalid={Boolean(erreurs.langue)}
              />
              {erreurs.langue && (
                <p className="message-erreur-champ">{erreurs.langue}</p>
              )}
            </div>
          </div>

          <div className="editeur-paroles">
            <div className="editeur-paroles__entete">
              <h2 className="editeur-paroles__titre">Paroles</h2>
              <p className="champ__aide">
                Blocs affichés dans l'ordre ci-dessous. Le refrain est mis en
                évidence lors de la lecture.
              </p>
            </div>

            {erreurs.paroles && (
              <p className="message-erreur-champ">{erreurs.paroles}</p>
            )}

            <ol className="editeur-blocs">
              {blocs.map((bloc, index) => {
                const estRefrain = bloc.type === "refrain";
                return (
                  <li
                    key={index}
                    className={`editeur-bloc ${
                      estRefrain ? "editeur-bloc--refrain" : ""
                    }`}
                  >
                    <div className="editeur-bloc__entete">
                      <select
                        className="editeur-bloc__type"
                        aria-label={`Type du bloc ${index + 1}`}
                        value={bloc.type}
                        onChange={(e) =>
                          modifierBloc(index, {
                            type: e.target.value as TypeBloc,
                          })
                        }
                      >
                        <option value="couplet">
                          {bloc.type === "couplet" && numerosBlocs[index]
                            ? `Couplet ${numerosBlocs[index]}`
                            : "Couplet"}
                        </option>
                        <option value="refrain">Refrain</option>
                      </select>
                      <div className="editeur-bloc__actions">
                        <button
                          type="button"
                          className="bouton-icone bouton-icone--petit"
                          onClick={() => deplacerBloc(index, -1)}
                          disabled={index === 0}
                          aria-label={`Monter le bloc ${index + 1}`}
                          title="Monter"
                        >
                          <IconeFlecheHaut taille={18} />
                        </button>
                        <button
                          type="button"
                          className="bouton-icone bouton-icone--petit"
                          onClick={() => deplacerBloc(index, 1)}
                          disabled={index === blocs.length - 1}
                          aria-label={`Descendre le bloc ${index + 1}`}
                          title="Descendre"
                        >
                          <IconeFlecheBas taille={18} />
                        </button>
                        <button
                          type="button"
                          className="bouton-icone bouton-icone--petit bouton-icone--danger"
                          onClick={() => supprimerBloc(index)}
                          aria-label={`Supprimer le bloc ${index + 1}`}
                          title="Supprimer ce bloc"
                        >
                          <IconePoubelle taille={18} />
                        </button>
                      </div>
                    </div>
                    <textarea
                      className="editeur-bloc__texte"
                      aria-label={`${
                        estRefrain ? "Texte du refrain" : "Texte du couplet"
                      } ${index + 1}`}
                      rows={4}
                      placeholder={
                        estRefrain
                          ? "Paroles du refrain…"
                          : "Paroles du couplet…"
                      }
                      value={bloc.texte}
                      onChange={(e) =>
                        modifierBloc(index, { texte: e.target.value })
                      }
                    />
                  </li>
                );
              })}
            </ol>

            <div className="editeur-paroles__ajouts">
              <button
                type="button"
                className="bouton bouton--secondaire bouton--petit"
                onClick={() => ajouterBloc("couplet")}
                aria-label="Ajouter un couplet"
                title="Ajouter un couplet"
              >
                <IconePlus taille={18} />
              </button>
              <button
                type="button"
                className="bouton bouton--secondaire bouton--petit"
                onClick={() => ajouterBloc("refrain")}
                aria-label="Ajouter un refrain"
                title="Ajouter un refrain"
              >
                <IconePlus taille={18} />
              </button>
            </div>
          </div>

          <div className="champ champ--fichier">
            <label htmlFor="cantique-audio">
              Fichier audio MP3{" "}
              <span className="champ__facultatif">
                (facultatif, 10 Mo maximum)
              </span>
            </label>
            {enEdition && cantique?.a_audio && (
              <p className="champ__aide">
                Un fichier audio est déjà associé à ce cantique. Choisissez un
                nouveau fichier pour le remplacer.
              </p>
            )}
            <input
              id="cantique-audio"
              name="audio"
              type="file"
              accept=".mp3,audio/mpeg"
              onChange={(e) => {
                setFichier(e.target.files?.[0] ?? null);
                effacerErreur("audio");
              }}
              aria-invalid={Boolean(erreurs.audio)}
              aria-describedby={erreurs.audio ? "erreur-audio" : undefined}
            />
            {fichier && (
              <p className="champ__aide">
                Fichier sélectionné : {fichier.name}
              </p>
            )}
            {erreurs.audio && (
              <p className="message-erreur-champ" id="erreur-audio">
                {erreurs.audio}
              </p>
            )}
          </div>

          <div className="formulaire-actions">
            <button
              type="submit"
              className="bouton bouton--primaire bouton--bloc"
              disabled={envoi || suppression || !enLigne}
            >
              {envoi
                ? enEdition
                  ? "Enregistrement…"
                  : "Publication…"
                : enEdition
                  ? "Enregistrer les modifications"
                  : "Publier le cantique"}
            </button>
          </div>
        </fieldset>
      </form>

      {enEdition && (
        <section className="carte zone-danger" aria-label="Suppression">
          <h2 className="zone-danger__titre">Supprimer ce cantique</h2>
          <p className="zone-danger__texte">
            Le cantique et son fichier audio seront définitivement supprimés du
            serveur, puis retirés des appareils à leur prochaine synchronisation.
          </p>
          <button
            type="button"
            className="bouton bouton--danger bouton--bloc"
            onClick={() => void supprimer()}
            disabled={suppression || envoi || !enLigne}
            aria-label={
              suppression ? "Suppression en cours" : "Supprimer ce cantique"
            }
            title="Supprimer ce cantique"
          >
            <IconePoubelle taille={18} />
          </button>
        </section>
      )}
    </div>
  );
}
