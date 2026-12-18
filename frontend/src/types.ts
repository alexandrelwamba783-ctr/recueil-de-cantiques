export type TypeBloc = "couplet" | "refrain";

export interface BlocParoles {
  type: TypeBloc;
  texte: string;
}

export interface Cantique {
  id: number;
  numero: number;
  titre: string;
  auteur: string;
  paroles: BlocParoles[];
  categorie: string;
  langue: string;
  a_audio: boolean;
  audio_version: string | null;
  publie_par: string;
  cree_le: string;
  modifie_le: string;
}

export interface CantiqueLocal extends Cantique {
  syncedAt: number;
}

export interface CategorieServeur {
  id: number;
  nom: string;
  cree_le: string;
}

export type Role = "membre" | "admin";

export interface Utilisateur {
  id: number;
  identifiant: string;
  prenom: string;
  nom: string;
  postnom: string;
  role: Role;
  date_inscription: string;
}

export interface Jetons {
  access: string;
  refresh: string;
}

export interface ReponseJetons extends Jetons {
  utilisateur: Utilisateur;
}

export interface FavoriLocal {
  cantiqueId: number;
  ajouteLe: number;
}

export interface AudioLocal {
  cantiqueId: number;
  blob: Blob;
  version: string;
  taille: number;
  enregistreLe: number;
}

export interface MetaLocal {
  cle: string;
  valeur: string;
}

export interface DonneesInscription {
  prenom: string;
  nom: string;
  postnom: string;
  mot_de_passe: string;
  est_administrateur: boolean;
  code_administrateur: string;
}

export interface DonneesConnexion {
  prenom: string;
  nom: string;
  postnom: string;
  mot_de_passe: string;
}
