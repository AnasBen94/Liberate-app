/**
 * Bibliothèque d'exercices et splits d'entraînement. Fonctions pures et testées.
 * Chaque split décrit des « emplacements » (muscle + type de mouvement) ; les exercices
 * sont choisis selon le matériel disponible, sans doublon dans une même séance.
 */
import type { Exercise, Session } from './organizer';

export type Muscle = 'pecs' | 'dos' | 'epaules' | 'biceps' | 'triceps' | 'quadriceps' | 'ischios' | 'fessiers' | 'mollets' | 'abdos' | 'cardio';
export type Equip = 'barre' | 'halteres' | 'machine' | 'poulie' | 'poids' | 'kettlebell' | 'elastique';
export type Kind = 'poly' | 'iso';

export interface ExerciseDef {
  id: string;
  name: string;
  muscle: Muscle;
  equip: Equip;
  kind: Kind;
  /** Exercice tenu (secondes) plutôt qu'en répétitions. */
  timed?: boolean;
  /** Conseil d'exécution en une phrase. */
  cue: string;
}

export const MUSCLES: Record<Muscle, string> = {
  pecs: 'Pectoraux',
  dos: 'Dos',
  epaules: 'Épaules',
  biceps: 'Biceps',
  triceps: 'Triceps',
  quadriceps: 'Quadriceps',
  ischios: 'Ischios',
  fessiers: 'Fessiers',
  mollets: 'Mollets',
  abdos: 'Abdos',
  cardio: 'Cardio',
};

export const EQUIP: Record<Equip, string> = {
  barre: 'Barre',
  halteres: 'Haltères',
  machine: 'Machine',
  poulie: 'Poulie',
  poids: 'Poids du corps',
  kettlebell: 'Kettlebell',
  elastique: 'Élastique',
};

const E = (id: string, name: string, muscle: Muscle, equip: Equip, kind: Kind, cue: string, timed = false): ExerciseDef => ({ id, name, muscle, equip, kind, cue, timed });

export const EXERCISES: ExerciseDef[] = [
  // Pectoraux
  E('dc-barre', 'Développé couché', 'pecs', 'barre', 'poly', 'Omoplates serrées, barre qui descend au bas des pecs.'),
  E('dc-halteres', 'Développé couché haltères', 'pecs', 'halteres', 'poly', 'Descends lentement, coudes à 45° du buste.'),
  E('di-barre', 'Développé incliné', 'pecs', 'barre', 'poly', 'Banc à 30°, la barre touche le haut des pecs.'),
  E('di-halteres', 'Développé incliné haltères', 'pecs', 'halteres', 'poly', 'Banc à 30°, haltères qui se rejoignent en haut.'),
  E('pompes', 'Pompes', 'pecs', 'poids', 'poly', 'Corps gainé de la tête aux pieds, poitrine près du sol.'),
  E('pompes-inclinees', 'Pompes pieds surélevés', 'pecs', 'poids', 'poly', 'Pieds sur un banc : on vise le haut des pecs.'),
  E('dips-pecs', 'Dips buste penché', 'pecs', 'poids', 'poly', 'Buste incliné vers l’avant, descends jusqu’à 90°.'),
  E('ecarte-halteres', 'Écarté haltères', 'pecs', 'halteres', 'iso', 'Bras légèrement fléchis, ouvre comme pour un câlin.'),
  E('pec-deck', 'Pec deck', 'pecs', 'machine', 'iso', 'Serre en haut une seconde, sans claquer les poignées.'),
  E('ecarte-poulie', 'Écarté à la poulie', 'pecs', 'poulie', 'iso', 'Croise légèrement les mains devant la poitrine.'),
  E('presse-pecs', 'Développé machine', 'pecs', 'machine', 'poly', 'Dos collé au dossier, pousse sans verrouiller les coudes.'),
  E('pompes-elastique', 'Pompes avec élastique', 'pecs', 'elastique', 'poly', 'Élastique dans le dos pour plus de résistance en haut.'),
  // Dos
  E('tractions', 'Tractions', 'dos', 'poids', 'poly', 'Tire la poitrine vers la barre, descends bras tendus.'),
  E('tirage-vertical', 'Tirage vertical', 'dos', 'poulie', 'poly', 'Barre vers le haut de la poitrine, coudes vers le bas.'),
  E('rowing-barre', 'Rowing barre', 'dos', 'barre', 'poly', 'Buste penché, dos plat, barre vers le nombril.'),
  E('rowing-haltere', 'Rowing haltère', 'dos', 'halteres', 'poly', 'Un genou sur le banc, coude qui frôle le buste.'),
  E('tirage-horizontal', 'Tirage horizontal', 'dos', 'poulie', 'poly', 'Poitrine sortie, ramène les mains au ventre.'),
  E('rowing-machine', 'Rowing machine', 'dos', 'machine', 'poly', 'Serre les omoplates en fin de mouvement.'),
  E('souleve-terre', 'Soulevé de terre', 'dos', 'barre', 'poly', 'Barre collée aux tibias, dos neutre, pousse avec les jambes.'),
  E('pullover-poulie', 'Pull-over à la poulie', 'dos', 'poulie', 'iso', 'Bras presque tendus, ramène la barre vers les cuisses.'),
  E('rowing-kettlebell', 'Rowing kettlebell', 'dos', 'kettlebell', 'poly', 'Dos plat, tire vers la hanche.'),
  E('rowing-inverse', 'Rowing inversé', 'dos', 'poids', 'poly', 'Sous une table ou une barre basse, corps gainé.'),
  E('tirage-elastique', 'Tirage élastique', 'dos', 'elastique', 'poly', 'Élastique fixé devant toi, tire vers le ventre.'),
  E('superman', 'Superman', 'dos', 'poids', 'iso', 'Allongé sur le ventre, lève bras et jambes 2 secondes.'),
  // Épaules
  E('dm-barre', 'Développé militaire', 'epaules', 'barre', 'poly', 'Debout, fessiers serrés, barre qui passe devant le visage.'),
  E('dm-halteres', 'Développé épaules haltères', 'epaules', 'halteres', 'poly', 'Assis dos droit, haltères à hauteur d’oreilles.'),
  E('elevations-laterales', 'Élévations latérales', 'epaules', 'halteres', 'iso', 'Monte jusqu’aux épaules, coudes légèrement fléchis.'),
  E('elevations-poulie', 'Élévations latérales poulie', 'epaules', 'poulie', 'iso', 'Tension constante, monte sans hausser les épaules.'),
  E('oiseau', 'Oiseau', 'epaules', 'halteres', 'iso', 'Buste penché, ouvre les bras vers l’arrière.'),
  E('face-pull', 'Face pull', 'epaules', 'poulie', 'iso', 'Corde vers le front, coudes hauts.'),
  E('pompes-pike', 'Pompes pike', 'epaules', 'poids', 'poly', 'Hanches hautes en V, la tête descend vers le sol.'),
  E('presse-epaules', 'Développé épaules machine', 'epaules', 'machine', 'poly', 'Pousse sans cambrer le bas du dos.'),
  E('elevations-elastique', 'Élévations latérales élastique', 'epaules', 'elastique', 'iso', 'Pied sur l’élastique, monte en douceur.'),
  E('dm-elastique', 'Développé épaules élastique', 'epaules', 'elastique', 'poly', 'Élastique sous les pieds, pousse au-dessus de la tête.'),
  E('face-pull-elastique', 'Face pull élastique', 'epaules', 'elastique', 'iso', 'Élastique fixé à hauteur du visage, coudes hauts.'),
  E('ytw', 'Y-T-W au sol', 'epaules', 'poids', 'iso', 'Allongé sur le ventre, dessine Y, T puis W avec les bras.'),
  // Biceps
  E('curl-barre', 'Curl barre', 'biceps', 'barre', 'iso', 'Coudes fixes le long du corps, pas d’élan.'),
  E('curl-halteres', 'Curl haltères', 'biceps', 'halteres', 'iso', 'Tourne la paume vers le haut en montant.'),
  E('curl-marteau', 'Curl marteau', 'biceps', 'halteres', 'iso', 'Pouces vers le haut, montée contrôlée.'),
  E('curl-poulie', 'Curl à la poulie', 'biceps', 'poulie', 'iso', 'Tension constante, serre en haut.'),
  E('curl-incline', 'Curl incliné', 'biceps', 'halteres', 'iso', 'Banc incliné, bras qui pendent derrière le buste.'),
  E('curl-elastique', 'Curl élastique', 'biceps', 'elastique', 'iso', 'Pieds sur l’élastique, coudes collés.'),
  E('tractions-supination', 'Tractions supination', 'biceps', 'poids', 'poly', 'Paumes vers toi, menton au-dessus de la barre.'),
  // Triceps
  E('dips', 'Dips', 'triceps', 'poids', 'poly', 'Buste droit, descends jusqu’à 90° aux coudes.'),
  E('dips-banc', 'Dips sur banc', 'triceps', 'poids', 'poly', 'Mains sur un banc derrière toi, coudes vers l’arrière.'),
  E('barre-front', 'Barre au front', 'triceps', 'barre', 'iso', 'Coudes fixes, la barre descend vers le front.'),
  E('extension-poulie', 'Extension à la poulie', 'triceps', 'poulie', 'iso', 'Coudes collés, pousse jusqu’à bras tendus.'),
  E('extension-haltere', 'Extension nuque haltère', 'triceps', 'halteres', 'iso', 'Haltère derrière la tête, coudes vers le plafond.'),
  E('dc-serre', 'Développé couché prise serrée', 'triceps', 'barre', 'poly', 'Mains à largeur d’épaules, coudes près du corps.'),
  E('pompes-diamant', 'Pompes diamant', 'triceps', 'poids', 'poly', 'Mains en losange sous la poitrine.'),
  E('kickback-elastique', 'Kickback élastique', 'triceps', 'elastique', 'iso', 'Buste penché, tends le bras vers l’arrière.'),
  // Quadriceps
  E('squat', 'Squat', 'quadriceps', 'barre', 'poly', 'Pieds largeur d’épaules, descends en gardant le dos droit.'),
  E('squat-goblet', 'Squat goblet', 'quadriceps', 'halteres', 'poly', 'Haltère contre la poitrine, coudes entre les genoux.'),
  E('presse', 'Presse à cuisses', 'quadriceps', 'machine', 'poly', 'Descends jusqu’à 90° sans décoller le bassin.'),
  E('fentes', 'Fentes marchées', 'quadriceps', 'halteres', 'poly', 'Grand pas, genou arrière qui frôle le sol.'),
  E('squat-bulgare', 'Squat bulgare', 'quadriceps', 'halteres', 'poly', 'Pied arrière sur un banc, buste légèrement penché.'),
  E('leg-extension', 'Leg extension', 'quadriceps', 'machine', 'iso', 'Tends complètement et marque une pause en haut.'),
  E('squat-poids', 'Squat au poids du corps', 'quadriceps', 'poids', 'poly', 'Bras devant toi, descends sous les genoux si tu peux.'),
  E('fentes-poids', 'Fentes alternées', 'quadriceps', 'poids', 'poly', 'Buste droit, pousse sur le talon avant pour remonter.'),
  E('squat-kettlebell', 'Squat kettlebell', 'quadriceps', 'kettlebell', 'poly', 'Kettlebell contre la poitrine, talons au sol.'),
  // Ischios
  E('sdt-roumain', 'Soulevé de terre roumain', 'ischios', 'barre', 'poly', 'Jambes presque tendues, hanches vers l’arrière.'),
  E('sdt-roumain-halteres', 'Roumain haltères', 'ischios', 'halteres', 'poly', 'Haltères qui glissent le long des cuisses, dos plat.'),
  E('leg-curl', 'Leg curl', 'ischios', 'machine', 'iso', 'Ramène les talons vers les fesses, redescends lentement.'),
  E('good-morning', 'Good morning', 'ischios', 'barre', 'poly', 'Barre sur les épaules, penche le buste dos droit.'),
  E('swing', 'Kettlebell swing', 'ischios', 'kettlebell', 'poly', 'Coup de hanches, les bras ne font que guider.'),
  E('pont-une-jambe', 'Pont fessier une jambe', 'ischios', 'poids', 'iso', 'Pousse sur le talon, bassin bien aligné.'),
  E('nordic', 'Nordic curl', 'ischios', 'poids', 'iso', 'Pieds bloqués, descends le plus lentement possible.'),
  // Fessiers
  E('hip-thrust', 'Hip thrust', 'fessiers', 'barre', 'poly', 'Dos sur un banc, serre les fessiers en haut.'),
  E('hip-thrust-haltere', 'Hip thrust haltère', 'fessiers', 'halteres', 'poly', 'Haltère sur les hanches, pause d’une seconde en haut.'),
  E('pont-fessier', 'Pont fessier', 'fessiers', 'poids', 'iso', 'Allongé, monte le bassin en serrant les fessiers.'),
  E('abduction', 'Abduction machine', 'fessiers', 'machine', 'iso', 'Ouvre les jambes en contrôlant le retour.'),
  E('kickback-poulie', 'Kickback à la poulie', 'fessiers', 'poulie', 'iso', 'Jambe tendue vers l’arrière, sans cambrer.'),
  E('marche-laterale', 'Marche latérale élastique', 'fessiers', 'elastique', 'iso', 'Élastique aux genoux, petits pas sur le côté.'),
  // Mollets
  E('mollets-debout', 'Mollets debout', 'mollets', 'machine', 'iso', 'Monte sur la pointe des pieds, pause en haut.'),
  E('mollets-halteres', 'Mollets haltères', 'mollets', 'halteres', 'iso', 'Sur une marche, amplitude complète.'),
  E('mollets-poids', 'Mollets sur une marche', 'mollets', 'poids', 'iso', 'Une jambe à la fois si c’est trop facile.'),
  // Abdos
  E('gainage', 'Gainage', 'abdos', 'poids', 'iso', 'Coudes sous les épaules, corps droit, respire.', true),
  E('gainage-lateral', 'Gainage latéral', 'abdos', 'poids', 'iso', 'Hanches hautes, alterne les côtés.', true),
  E('crunch', 'Crunch', 'abdos', 'poids', 'iso', 'Enroule le haut du dos, sans tirer sur la nuque.'),
  E('releve-jambes', 'Relevé de jambes', 'abdos', 'poids', 'iso', 'Suspendu ou allongé, monte les jambes sans élan.'),
  E('crunch-poulie', 'Crunch à la poulie', 'abdos', 'poulie', 'iso', 'À genoux, enroule le buste vers le sol.'),
  E('russian-twist', 'Russian twist', 'abdos', 'poids', 'iso', 'Pieds décollés, tourne les épaules de chaque côté.'),
  E('mountain-climbers', 'Mountain climbers', 'abdos', 'poids', 'iso', 'En planche, ramène les genoux vite et alterné.', true),
  // Cardio
  E('velo', 'Vélo', 'cardio', 'machine', 'iso', 'Rythme où tu peux encore parler.', true),
  E('rameur', 'Rameur', 'cardio', 'machine', 'iso', 'Jambes, puis buste, puis bras.', true),
  E('burpees', 'Burpees', 'cardio', 'poids', 'iso', 'Pompe, saut, et on recommence à ton rythme.', true),
  E('corde', 'Corde à sauter', 'cardio', 'poids', 'iso', 'Petits sauts sur l’avant des pieds.', true),
];

export const byId = (id: string) => EXERCISES.find((e) => e.id === id);

/** Matériel accessible selon la réponse « Ton matériel » de l'inscription. */
export function equipFor(materiel: string | undefined): Equip[] {
  if (materiel === 'Poids du corps') return ['poids', 'elastique'];
  if (materiel === 'Haltères à la maison') return ['halteres', 'kettlebell', 'poids', 'elastique'];
  return ['barre', 'halteres', 'poulie', 'machine', 'kettlebell', 'poids', 'elastique'];
}

/* ------------------------------------------------------------------------------------- splits */

interface Slot {
  muscle: Muscle;
  kind?: Kind;
}
export interface SplitDay {
  name: string;
  slots: Slot[];
}
export interface SplitDef {
  id: string;
  name: string;
  /** Séances par semaine conseillées. */
  perWeek: number[];
  description: string;
  days: SplitDay[];
}

const P = (muscle: Muscle): Slot => ({ muscle, kind: 'poly' });
const I = (muscle: Muscle): Slot => ({ muscle, kind: 'iso' });

export const SPLITS: SplitDef[] = [
  {
    id: 'full-body',
    name: 'Full body',
    perWeek: [1, 2, 3],
    description: 'Tout le corps à chaque séance. Idéal pour débuter ou avec peu de temps.',
    days: [
      { name: 'Full body A', slots: [P('quadriceps'), P('pecs'), P('dos'), P('epaules'), I('ischios'), I('abdos')] },
      { name: 'Full body B', slots: [P('ischios'), P('dos'), P('pecs'), P('quadriceps'), I('biceps'), I('triceps'), I('abdos')] },
    ],
  },
  {
    id: 'haut-bas',
    name: 'Haut / Bas',
    perWeek: [4],
    description: 'Haut du corps, puis jambes, deux fois par semaine. Bon équilibre volume et récupération.',
    days: [
      { name: 'Haut A', slots: [P('pecs'), P('dos'), P('epaules'), P('dos'), I('biceps'), I('triceps')] },
      { name: 'Bas A', slots: [P('quadriceps'), P('ischios'), P('fessiers'), I('quadriceps'), I('mollets'), I('abdos')] },
      { name: 'Haut B', slots: [P('dos'), P('pecs'), I('epaules'), I('pecs'), I('biceps'), I('triceps')] },
      { name: 'Bas B', slots: [P('ischios'), P('quadriceps'), P('fessiers'), I('ischios'), I('mollets'), I('abdos')] },
    ],
  },
  {
    id: 'ppl',
    name: 'Push / Pull / Legs',
    perWeek: [3, 6],
    description: 'Poussée (pecs, épaules, triceps), tirage (dos, biceps), jambes. Le grand classique.',
    days: [
      { name: 'Push', slots: [P('pecs'), P('epaules'), P('pecs'), I('epaules'), I('triceps'), I('triceps')] },
      { name: 'Pull', slots: [P('dos'), P('dos'), P('dos'), I('epaules'), I('biceps'), I('biceps')] },
      { name: 'Legs', slots: [P('quadriceps'), P('ischios'), P('quadriceps'), I('ischios'), I('mollets'), I('abdos')] },
    ],
  },
  {
    id: 'ppl-hb',
    name: 'PPL + Haut / Bas',
    perWeek: [5],
    description: 'Push, Pull, Legs, puis Haut et Bas : chaque muscle travaillé deux fois en 5 jours.',
    days: [
      { name: 'Push', slots: [P('pecs'), P('epaules'), P('pecs'), I('epaules'), I('triceps')] },
      { name: 'Pull', slots: [P('dos'), P('dos'), I('epaules'), I('biceps'), I('biceps')] },
      { name: 'Legs', slots: [P('quadriceps'), P('ischios'), P('fessiers'), I('mollets'), I('abdos')] },
      { name: 'Haut', slots: [P('pecs'), P('dos'), P('epaules'), I('biceps'), I('triceps')] },
      { name: 'Bas', slots: [P('ischios'), P('quadriceps'), I('fessiers'), I('mollets'), I('abdos')] },
    ],
  },
  {
    id: 'arnold',
    name: 'Arnold split',
    perWeek: [3, 6],
    description: 'Pecs et dos ensemble, épaules et bras, puis jambes. Pour les confirmés qui aiment le volume.',
    days: [
      { name: 'Pecs et dos', slots: [P('pecs'), P('dos'), P('pecs'), P('dos'), I('pecs'), I('abdos')] },
      { name: 'Épaules et bras', slots: [P('epaules'), I('epaules'), I('epaules'), I('biceps'), I('triceps'), I('biceps'), I('triceps')] },
      { name: 'Jambes', slots: [P('quadriceps'), P('ischios'), P('quadriceps'), I('ischios'), I('mollets'), I('abdos')] },
    ],
  },
  {
    id: 'split-muscle',
    name: 'Un muscle par jour',
    perWeek: [5],
    description: 'Pecs, dos, jambes, épaules, bras : une grosse séance par groupe musculaire.',
    days: [
      { name: 'Pectoraux', slots: [P('pecs'), P('pecs'), P('pecs'), I('pecs'), I('triceps')] },
      { name: 'Dos', slots: [P('dos'), P('dos'), P('dos'), I('dos'), I('biceps')] },
      { name: 'Jambes', slots: [P('quadriceps'), P('ischios'), P('quadriceps'), P('fessiers'), I('mollets')] },
      { name: 'Épaules', slots: [P('epaules'), I('epaules'), I('epaules'), I('epaules'), I('abdos')] },
      { name: 'Bras', slots: [P('triceps'), I('biceps'), I('triceps'), I('biceps'), I('triceps'), I('biceps')] },
    ],
  },
  {
    id: 'cardio-renfo',
    name: 'Cardio + renfo',
    perWeek: [2, 3, 4],
    description: 'Circuit corps entier et cardio. Pour la forme et l’endurance plutôt que la masse.',
    days: [
      { name: 'Circuit A', slots: [P('quadriceps'), P('pecs'), P('dos'), I('abdos'), I('cardio'), I('cardio')] },
      { name: 'Circuit B', slots: [P('ischios'), P('epaules'), P('dos'), I('fessiers'), I('abdos'), I('cardio')] },
    ],
  },
];

export const splitById = (id: string | undefined) => SPLITS.find((s) => s.id === id);

/** Split conseillé selon le nombre de séances par semaine et le niveau. */
export function recommendedSplit(perWeek: number, niveau?: string): SplitDef {
  const debutant = niveau !== 'Intermédiaire' && niveau !== 'Confirmé';
  if (perWeek <= 2 || (debutant && perWeek <= 3)) return splitById('full-body')!;
  if (perWeek === 3) return splitById('ppl')!;
  if (perWeek === 4) return splitById('haut-bas')!;
  if (perWeek === 5) return splitById(debutant ? 'ppl-hb' : 'split-muscle')!;
  return splitById('ppl')!;
}

/** Séries, répétitions et repos selon le niveau et le type d'exercice. */
function dose(ex: ExerciseDef, niveau?: string): Pick<Exercise, 'sets' | 'reps' | 'restSec'> {
  const lvl = niveau === 'Confirmé' ? 2 : niveau === 'Intermédiaire' ? 1 : 0;
  if (ex.timed) return ex.muscle === 'cardio' ? { sets: 1, reps: lvl ? '12 min' : '8 min', restSec: 60 } : { sets: 3, reps: ['30 s', '45 s', '60 s'][lvl], restSec: 45 };
  if (ex.kind === 'poly') return { sets: lvl ? 4 : 3, reps: ['10', '8-10', '6-8'][lvl], restSec: [90, 120, 150][lvl] };
  return { sets: lvl === 2 ? 4 : 3, reps: ['12', '10-12', '10-12'][lvl], restSec: 75 };
}

/** Tous les exercices possibles pour un emplacement, dans l'ordre de préférence. */
export function candidates(slot: { muscle: Muscle; kind?: Kind }, equip: Equip[]): ExerciseDef[] {
  // Ordre de préférence du matériel (en salle : barre et haltères avant l'élastique).
  const pool = EXERCISES.filter((e) => e.muscle === slot.muscle && equip.includes(e.equip)).sort((a, b) => equip.indexOf(a.equip) - equip.indexOf(b.equip));
  const exact = pool.filter((e) => !slot.kind || e.kind === slot.kind);
  return exact.length ? [...exact, ...pool.filter((e) => !exact.includes(e))] : pool;
}

export interface SessionExercise extends Exercise {
  exId: string;
  muscle: Muscle;
  cue: string;
}
export interface SplitSession extends Session {
  exercises: SessionExercise[];
  dayIndex: number;
  splitId: string;
}

/**
 * Séance d'un jour du split : un exercice par emplacement, sans doublon, en tournant
 * dans les variantes d'un jour à l'autre. `swaps` remplace un emplacement par un exercice choisi.
 */
export function buildSession(split: SplitDef, dayIndex: number, opts: { materiel?: string; niveau?: string; swaps?: Record<string, string> } = {}): SplitSession {
  const day = split.days[((dayIndex % split.days.length) + split.days.length) % split.days.length];
  const di = split.days.indexOf(day);
  const equip = equipFor(opts.materiel);
  const used = new Set<string>();
  const exercises: SessionExercise[] = [];
  day.slots.forEach((slot, si) => {
    const chosen = opts.swaps?.[`${split.id}:${di}:${si}`];
    let list = candidates(slot, equip).filter((e) => !used.has(e.id));
    // Peu de matériel : on se rabat sur un muscle voisin plutôt que de répéter un exercice.
    for (const m of NEAR[slot.muscle]) {
      if (list.length) break;
      list = candidates({ muscle: m, kind: slot.kind }, equip).filter((e) => !used.has(e.id));
    }
    // L'élastique reste une alternative : on ne le choisit d'office que s'il n'y a rien d'autre.
    const main = list.filter((e) => e.equip !== 'elastique');
    const from = main.length ? main : list;
    const pick = (chosen && byId(chosen)) || from[(di + si) % Math.max(1, Math.min(from.length, 3))] || from[0];
    if (!pick) return;
    used.add(pick.id);
    exercises.push({ name: pick.name, exId: pick.id, muscle: pick.muscle, cue: pick.cue, ...dose(pick, opts.niveau) });
  });
  return { name: day.name, day: null, exercises, dayIndex: di, splitId: split.id };
}

const NEAR: Record<Muscle, Muscle[]> = {
  pecs: ['triceps', 'epaules'],
  dos: ['biceps', 'epaules'],
  epaules: ['pecs', 'triceps', 'dos'],
  biceps: ['dos'],
  triceps: ['pecs', 'epaules'],
  quadriceps: ['fessiers', 'ischios'],
  ischios: ['fessiers', 'quadriceps'],
  fessiers: ['ischios', 'quadriceps'],
  mollets: ['quadriceps', 'cardio'],
  abdos: ['cardio'],
  cardio: ['abdos'],
};

/** Muscles travaillés dans une journée, dans l'ordre, sans doublon. */
export const dayMuscles = (day: SplitDay) => [...new Set(day.slots.map((s) => s.muscle))];

/** Alternatives pour remplacer un exercice pendant la séance (même muscle, matériel disponible). */
export function alternatives(exId: string, materiel?: string, limit = 6): ExerciseDef[] {
  const cur = byId(exId);
  if (!cur) return [];
  return candidates({ muscle: cur.muscle, kind: cur.kind }, equipFor(materiel))
    .filter((e) => e.id !== exId)
    .slice(0, limit);
}

/** Dose pour un exercice de remplacement, au même niveau. */
export const doseFor = (ex: ExerciseDef, niveau?: string) => dose(ex, niveau);
