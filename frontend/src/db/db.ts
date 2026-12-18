import Dexie, { type Table } from "dexie";
import type {
  AudioLocal,
  CantiqueLocal,
  FavoriLocal,
  MetaLocal,
} from "../types";

/**
 * Copie locale (IndexedDB) : cantiques complets avec paroles, favoris,
 * audios téléchargés et métadonnées de synchronisation.
 */
class BaseLocale extends Dexie {
  cantiques!: Table<CantiqueLocal, number>;
  favoris!: Table<FavoriLocal, number>;
  audios!: Table<AudioLocal, number>;
  meta!: Table<MetaLocal, string>;

  constructor() {
    super("recueil-de-cantiques");
    this.version(1).stores({
      cantiques: "id, numero, categorie",
      favoris: "cantiqueId",
      audios: "cantiqueId",
      meta: "cle",
    });
  }
}

export const db = new BaseLocale();
