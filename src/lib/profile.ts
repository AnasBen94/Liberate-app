import type { GoalId, Profile } from './types';
import type { DomainId } from '@/theme';

export const GOALS: { id: GoalId; domain: DomainId; label: string }[] = [
  { id: 'salle', domain: 'corps', label: 'Aller à la salle régulièrement' },
  { id: 'nutri', domain: 'corps', label: 'Mieux manger, suivre mes calories' },
  { id: 'sommeil', domain: 'corps', label: 'Mieux dormir' },
  { id: 'apprendre', domain: 'esprit', label: 'Apprendre quelque chose de nouveau' },
  { id: 'moral', domain: 'esprit', label: 'Prendre soin de mon moral' },
  { id: 'famille', domain: 'liens', label: 'Plus de temps avec ma famille' },
  { id: 'amis', domain: 'liens', label: 'Voir plus mes amis' },
  { id: 'couple', domain: 'liens', label: 'Prendre soin de mon couple' },
  { id: 'sortir', domain: 'fun', label: 'Sortir et découvrir plus' },
  { id: 'ecran', domain: 'fun', label: 'Moins de temps sur mon téléphone' },
];

export const MAX_GOALS = 3;
export const MIN_AGE = 15;
export const STUDENT = 'Étudiant·e';

export const emptyProfile = (): Profile => ({
  prenom: '',
  source: '',
  age: null,
  naissance: null,
  genre: null,
  activites: [],
  metier: '',
  ecole: '',
  niveauEtudes: '',
  goals: [],
  salle: { nom: '', seances: 3, niveau: '', materiel: '' },
  nutrition: {
    tailleCm: null,
    poidsKg: null,
    but: 'garder',
    poidsCibleKg: null,
    rythmeKg: 0.5,
    regime: 'Classique',
    allergies: [],
  },
  sommeil: { lever: 7 * 60, heures: 7.5 },
  apprentissage: { sujet: '', minutes: 20 },
  liens: { familleJours: 7, amisParSemaine: 1, coupleParSemaine: 2 },
  fun: { sortiesParSemaine: 1, ecranMaxH: 3 },
  moral: { frequence: 'Chaque jour' },
  blocages: [],
  email: '',
  tel: '',
  healthConnect: null,
  notifications: null,
  consent: { cgu: false, sante: false, date: null },
});

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const TEL_RE = /^\+?[0-9][0-9 .-]{7,16}[0-9]$/;

export const isEmail = (v: string) => EMAIL_RE.test(v.trim());
export const isTel = (v: string) => !v.trim() || TEL_RE.test(v.trim());

export const fmtTime = (minutes: number) => {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h} h${mm ? ' ' + String(mm).padStart(2, '0') : ''}`;
};

export const fmtHours = (h: number) => {
  const m = Math.round(h * 60);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
};

export const fmtNumber = (n: number) => Math.round(n).toLocaleString('fr-FR');
