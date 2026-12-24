/**
 * Identité visuelle sans avatar : une photo de profil, ou une silhouette neutre sur une couleur, avec
 * le symbole de progression (œuf → chenille → cocon → papillon → légende) en cadre autour.
 * Les récompenses cosmétiques sont gratuites et suivent toujours une vraie action (une montée de niveau) :
 * couleurs de profil et titres. Rien ne s'achète.
 */
import { tr } from '@/i18n/tr';

/** Nuances de violet du profil : 4 dès le départ, les autres débloquées par niveau. */
export const PROFILE_COLORS: { color: string; level: number }[] = [
  { color: '#C9C2F2', level: 1 }, // lilas
  { color: '#DDBBF5', level: 1 }, // mauve
  { color: '#E0D2FC', level: 1 }, // lavande
  { color: '#BBA8F7', level: 1 }, // iris
  { color: '#CDB0F5', level: 3 }, // glycine
  { color: '#B3B0FA', level: 3 }, // pervenche
  { color: '#A98AF0', level: 5 }, // améthyste
  { color: '#C490F0', level: 5 }, // orchidée
  { color: '#7E6CF2', level: 7 }, // violet vif
  { color: '#6B3FA8', level: 7 }, // prune
  { color: '#2A1F55', level: 9 }, // nuit
  { color: '#5630B0', level: 10 }, // violet royal
];

export const colorAt = (i: number | null | undefined) => PROFILE_COLORS[i ?? 0]?.color ?? PROFILE_COLORS[0].color;
export const colorUnlocked = (i: number, level: number) => (PROFILE_COLORS[i]?.level ?? 99) <= level;

/** Couleur par défaut d'un ami : toujours la même pour un même nom, parmi les couleurs de départ. */
export function colorFor(seed: string): number {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 4;
}

/** Première lettre affichable d'un prénom (sans espace ni ponctuation), en majuscule. */
export function initial(name: string | null | undefined): string {
  const m = (name ?? '').trim().match(/\p{L}|\p{N}/u);
  return m ? m[0].toLocaleUpperCase() : '';
}

export type Stage = 'egg' | 'caterpillar' | 'cocoon' | 'butterfly' | 'legend';

/** Symbole de progression du niveau (10 niveaux). */
export function stageOf(level: number): Stage {
  if (level <= 1) return 'egg';
  if (level <= 4) return 'caterpillar';
  if (level <= 6) return 'cocoon';
  if (level <= 9) return 'butterfly';
  return 'legend';
}

/** Couleur du cadre de niveau autour de la photo. */
export const STAGE_RING: Record<Stage, string> = {
  egg: '#D9D6E8',
  caterpillar: '#B07AE0',
  cocoon: '#9F6BEE',
  butterfly: '#8557EE',
  legend: '#7033DB',
};

export const stageLabel = (s: Stage) =>
  ({ egg: tr('Œuf'), caterpillar: tr('Chenille'), cocoon: tr('Cocon'), butterfly: tr('Papillon'), legend: tr('Légendaire') })[s];

/** Titres, un par niveau, neutres et gagnés en progressant. */
export const TITLES: { id: string; level: number; label: () => string }[] = [
  { id: 'depart', level: 1, label: () => tr('Nouveau départ') },
  { id: 'curieux', level: 2, label: () => tr('Esprit curieux') },
  { id: 'matin', level: 3, label: () => tr('Énergie du matin') },
  { id: 'tranquille', level: 4, label: () => tr('Force tranquille') },
  { id: 'equipe', level: 5, label: () => tr('Cœur d’équipe') },
  { id: 'decouverte', level: 6, label: () => tr('Soif de découverte') },
  { id: 'pilier', level: 7, label: () => tr('Pilier du quotidien') },
  { id: 'vraie-vie', level: 8, label: () => tr('Vraie vie') },
  { id: 'envol', level: 9, label: () => tr('Envol') },
  { id: 'legende', level: 10, label: () => tr('Légende vivante') },
];

export const titleUnlocked = (id: string, level: number) => (TITLES.find((t) => t.id === id)?.level ?? 99) <= level;

/** Titre affiché : celui choisi s'il est débloqué, sinon le dernier débloqué. */
export function titleFor(id: string | null | undefined, level: number): string {
  const chosen = TITLES.find((t) => t.id === id && t.level <= level);
  const best = [...TITLES].reverse().find((t) => t.level <= level) ?? TITLES[0];
  return (chosen ?? best).label();
}

/** Ce qu'une montée de niveau débloque, pour l'écran de niveau. */
export function unlocksAt(level: number): { kind: 'stage' | 'color' | 'title'; label: string; color?: string }[] {
  const out: { kind: 'stage' | 'color' | 'title'; label: string; color?: string }[] = [];
  if (level > 1 && stageOf(level) !== stageOf(level - 1)) out.push({ kind: 'stage', label: tr('Cadre {0}', stageLabel(stageOf(level))) });
  for (const c of PROFILE_COLORS) if (c.level === level && level > 1) out.push({ kind: 'color', label: tr('Nouvelle couleur'), color: c.color });
  const t = TITLES.find((x) => x.level === level && level > 1);
  if (t) out.push({ kind: 'title', label: tr('Titre « {0} »', t.label()) });
  return out;
}

/** Accès à la caméra : ce que l'appli doit faire selon la réponse du téléphone. */
export type PermissionOutcome = 'granted' | 'ask' | 'settings';
export function permissionOutcome(p: { granted: boolean; canAskAgain: boolean }): PermissionOutcome {
  if (p.granted) return 'granted';
  return p.canAskAgain ? 'ask' : 'settings';
}

/** Raison d'un refus de la photo (modération, réseau…) en une phrase pour la personne. */
export function photoErrorText(reason: string): string {
  switch (reason) {
    case 'nudity':
    case 'violence':
    case 'weapon':
    case 'drugs':
    case 'hate':
    case 'text':
    case 'contact':
    case 'refused':
      return tr('Cette photo ne peut pas être utilisée comme photo de profil. Choisis-en une autre.');
    case 'quota':
      return tr('Tu as changé de photo plusieurs fois aujourd’hui. Réessaie demain.');
    case 'too_big':
    case 'format':
      return tr('Cette photo n’a pas pu être lue. Essaie avec une autre.');
    case 'unavailable':
      return tr('La vérification des photos est indisponible. Réessaie dans un moment.');
    case 'settings':
      return tr('L’appareil photo est bloqué pour Liberate. Autorise-le dans les réglages du téléphone.');
    case 'denied':
      return tr('Sans accès à l’appareil photo, choisis plutôt une photo dans ta galerie.');
    default:
      return tr('La photo n’a pas pu être envoyée. Vérifie ta connexion.');
  }
}

/** Nom du fichier déposé pour vérification (le serveur n'accepte que ce format). */
export const uploadName = (now = Date.now(), rnd = Math.random()) => `upload-${now}-${Math.floor(rnd * 1e6)}.jpg`;

/** Pourquoi le scan du visage n'a rien donné. */
export function scanErrorText(reason: string): string {
  switch (reason) {
    case 'no_face':
      return tr('On ne voit pas bien ton visage. Mets-toi face à la lumière et réessaie.');
    case 'many_faces':
      return tr('Il y a plusieurs visages sur la photo. Prends-en une où il n’y a que toi.');
    case 'refused':
      return tr('Cette photo ne peut pas servir à créer un avatar. Choisis-en une autre.');
    case 'quota':
      return tr('Tu as déjà fait 5 scans aujourd’hui. Réessaie demain, ou règle ton avatar à la main.');
    case 'auth':
      return tr('Le scan a besoin d’un compte. Tu peux créer ton avatar à la main sans compte.');
    case 'unavailable':
      return tr('Le scan est indisponible. Réessaie dans un moment, ou règle ton avatar à la main.');
    default:
      return photoErrorText(reason);
  }
}
