
import type { Memoji, PicMode } from './memoji';
import type { PortraitId } from './portraits';
import type { DomainId } from '@/theme';

export type GoalId =
  | 'salle'
  | 'nutri'
  | 'sommeil'
  | 'apprendre'
  | 'moral'
  | 'famille'
  | 'amis'
  | 'couple'
  | 'sortir'
  | 'ecran';

export type Genre = 'Femme' | 'Homme' | 'Non-binaire' | 'Je préfère ne pas dire';
export type NutriBut = 'perdre' | 'garder' | 'muscle';

export interface Profile {
  prenom: string;
  /** Photo de profil sur le téléphone (absente : silhouette neutre sur la couleur choisie). */
  photo?: string | null;
  /** Même photo, vérifiée et enregistrée sur le serveur (visible par les amis seulement). */
  photoPath?: string | null;
  /** Ce qui s'affiche : avatar, photo ou initiale. Absent : la photo s'il y en a une, sinon l'initiale. */
  picMode?: PicMode | null;
  /** Avatar dessiné façon Memoji (visible par les amis). Ancien éditeur, gardé pour qui l'a déjà. */
  memoji?: Memoji | null;
  /** Avatar 3D prêt à choisir (`portraits.ts`). Prioritaire sur l'image de l'Atelier, qui reste gardée. */
  portrait?: PortraitId | null;
  /** Avatar de l'Atelier : image sur le téléphone, même image vérifiée sur le serveur, et réglages pour la retoucher. */
  avatarImage?: string | null;
  avatarPath?: string | null;
  atelier?: string | null;
  /** Couleur de profil (index dans PROFILE_COLORS). */
  color?: number;
  /** Titre choisi (TITLES). */
  title?: string | null;
  source: string;
  /** Âge, toujours déduit de la date de naissance quand elle est connue. */
  age: number | null;
  /** Date de naissance, AAAA-MM-JJ. */
  naissance: string | null;
  genre: Genre | null;
  activites: string[];
  metier: string;
  ecole: string;
  niveauEtudes: string;
  goals: GoalId[];
  salle: { nom: string; seances: number; niveau: string; materiel: string };
  nutrition: {
    tailleCm: number | null;
    poidsKg: number | null;
    but: NutriBut;
    poidsCibleKg: number | null;
    rythmeKg: number; // kg par semaine visés (perte ou prise)
    regime: string;
    allergies: string[];
  };
  sommeil: { lever: number; heures: number }; // lever en minutes depuis minuit
  apprentissage: { sujet: string; minutes: number };
  liens: { familleJours: number; amisParSemaine: number; coupleParSemaine: number };
  fun: { sortiesParSemaine: number; ecranMaxH: number };
  moral: { frequence: string };
  blocages: string[];
  email: string;
  tel: string;
  healthConnect: 'oui' | 'plus-tard' | null;
  notifications: boolean | null;
  consent: { cgu: boolean; sante: boolean; date: string | null };
  /** Réponses au questionnaire du premier lancement (santé, social, focus). */
  survey?: Record<string, string[]>;
}

export interface Plan {
  kcal: number;
  proteinesG: number;
  glucidesG: number;
  lipidesG: number;
  eauMl: number;
  kcalFloorApplied: boolean;
  rythmeKg: number;
  seances: number;
  sommeilH: number;
  coucher: number; // minutes depuis minuit
  apprendreMin: number;
}

export interface Quest {
  id: string;
  domain: DomainId;
  title: string;
  detail: string;
  xp: number;
  coachDone: string;
}

export interface Meal {
  id: string;
  label: string;
  kcal: number;
  proteinesG: number;
  glucidesG: number;
  lipidesG: number;
  at: string; // ISO
}
