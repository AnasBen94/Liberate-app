/**
 * Bibliothèque d'exercices et splits d'entraînement. Fonctions pures et testées.
 * Chaque split décrit des « emplacements » (muscle + type de mouvement) ; les exercices
 * sont choisis selon le matériel disponible, sans doublon dans une même séance.
 */
import type { Exercise, Session } from './organizer';
import { tr } from '@/i18n/tr';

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
  pecs: tr('Pectoraux'),
  dos: tr('Dos'),
  epaules: tr('Épaules'),
  biceps: tr('Biceps'),
  triceps: tr('Triceps'),
  quadriceps: tr('Quadriceps'),
  ischios: tr('Ischios'),
  fessiers: tr('Fessiers'),
  mollets: tr('Mollets'),
  abdos: tr('Abdos'),
  cardio: tr('Cardio'),
};

export const EQUIP: Record<Equip, string> = {
  barre: tr('Barre'),
  halteres: tr('Haltères'),
  machine: tr('Machine'),
  poulie: tr('Poulie'),
  poids: 'Poids du corps',
  kettlebell: tr('Kettlebell'),
  elastique: tr('Élastique'),
};

const E = (id: string, name: string, muscle: Muscle, equip: Equip, kind: Kind, cue: string, timed = false): ExerciseDef => ({ id, name, muscle, equip, kind, cue, timed });

export const EXERCISES: ExerciseDef[] = [
  // Pectoraux
  E('dc-barre', tr('Développé couché'), 'pecs', 'barre', 'poly', tr('Omoplates serrées, barre qui descend au bas des pecs.')),
  E('dc-halteres', tr('Développé couché haltères'), 'pecs', 'halteres', 'poly', tr('Descends lentement, coudes à 45° du buste.')),
  E('di-barre', tr('Développé incliné'), 'pecs', 'barre', 'poly', tr('Banc à 30°, la barre touche le haut des pecs.')),
  E('di-halteres', tr('Développé incliné haltères'), 'pecs', 'halteres', 'poly', tr('Banc à 30°, haltères qui se rejoignent en haut.')),
  E('pompes', tr('Pompes'), 'pecs', 'poids', 'poly', tr('Corps gainé de la tête aux pieds, poitrine près du sol.')),
  E('pompes-inclinees', tr('Pompes pieds surélevés'), 'pecs', 'poids', 'poly', tr('Pieds sur un banc : on vise le haut des pecs.')),
  E('dips-pecs', tr('Dips buste penché'), 'pecs', 'poids', 'poly', tr('Buste incliné vers l’avant, descends jusqu’à 90°.')),
  E('ecarte-halteres', tr('Écarté haltères'), 'pecs', 'halteres', 'iso', tr('Bras légèrement fléchis, ouvre comme pour un câlin.')),
  E('pec-deck', tr('Pec deck'), 'pecs', 'machine', 'iso', tr('Serre en haut une seconde, sans claquer les poignées.')),
  E('ecarte-poulie', tr('Écarté à la poulie'), 'pecs', 'poulie', 'iso', tr('Croise légèrement les mains devant la poitrine.')),
  E('presse-pecs', tr('Développé machine'), 'pecs', 'machine', 'poly', tr('Dos collé au dossier, pousse sans verrouiller les coudes.')),
  E('pompes-elastique', tr('Pompes avec élastique'), 'pecs', 'elastique', 'poly', tr('Élastique dans le dos pour plus de résistance en haut.')),
  // Dos
  E('tractions', tr('Tractions'), 'dos', 'poids', 'poly', tr('Tire la poitrine vers la barre, descends bras tendus.')),
  E('tirage-vertical', tr('Tirage vertical'), 'dos', 'poulie', 'poly', tr('Barre vers le haut de la poitrine, coudes vers le bas.')),
  E('rowing-barre', tr('Rowing barre'), 'dos', 'barre', 'poly', tr('Buste penché, dos plat, barre vers le nombril.')),
  E('rowing-haltere', tr('Rowing haltère'), 'dos', 'halteres', 'poly', tr('Un genou sur le banc, coude qui frôle le buste.')),
  E('tirage-horizontal', tr('Tirage horizontal'), 'dos', 'poulie', 'poly', tr('Poitrine sortie, ramène les mains au ventre.')),
  E('rowing-machine', tr('Rowing machine'), 'dos', 'machine', 'poly', tr('Serre les omoplates en fin de mouvement.')),
  E('souleve-terre', tr('Soulevé de terre'), 'dos', 'barre', 'poly', tr('Barre collée aux tibias, dos neutre, pousse avec les jambes.')),
  E('pullover-poulie', tr('Pull-over à la poulie'), 'dos', 'poulie', 'iso', tr('Bras presque tendus, ramène la barre vers les cuisses.')),
  E('rowing-kettlebell', tr('Rowing kettlebell'), 'dos', 'kettlebell', 'poly', tr('Dos plat, tire vers la hanche.')),
  E('rowing-inverse', tr('Rowing inversé'), 'dos', 'poids', 'poly', tr('Sous une table ou une barre basse, corps gainé.')),
  E('tirage-elastique', tr('Tirage élastique'), 'dos', 'elastique', 'poly', tr('Élastique fixé devant toi, tire vers le ventre.')),
  E('superman', tr('Superman'), 'dos', 'poids', 'iso', tr('Allongé sur le ventre, lève bras et jambes 2 secondes.')),
  // Épaules
  E('dm-barre', tr('Développé militaire'), 'epaules', 'barre', 'poly', tr('Debout, fessiers serrés, barre qui passe devant le visage.')),
  E('dm-halteres', tr('Développé épaules haltères'), 'epaules', 'halteres', 'poly', tr('Assis dos droit, haltères à hauteur d’oreilles.')),
  E('elevations-laterales', tr('Élévations latérales'), 'epaules', 'halteres', 'iso', tr('Monte jusqu’aux épaules, coudes légèrement fléchis.')),
  E('elevations-poulie', tr('Élévations latérales poulie'), 'epaules', 'poulie', 'iso', tr('Tension constante, monte sans hausser les épaules.')),
  E('oiseau', tr('Oiseau'), 'epaules', 'halteres', 'iso', tr('Buste penché, ouvre les bras vers l’arrière.')),
  E('face-pull', tr('Face pull'), 'epaules', 'poulie', 'iso', tr('Corde vers le front, coudes hauts.')),
  E('pompes-pike', tr('Pompes pike'), 'epaules', 'poids', 'poly', tr('Hanches hautes en V, la tête descend vers le sol.')),
  E('presse-epaules', tr('Développé épaules machine'), 'epaules', 'machine', 'poly', tr('Pousse sans cambrer le bas du dos.')),
  E('elevations-elastique', tr('Élévations latérales élastique'), 'epaules', 'elastique', 'iso', tr('Pied sur l’élastique, monte en douceur.')),
  E('dm-elastique', tr('Développé épaules élastique'), 'epaules', 'elastique', 'poly', tr('Élastique sous les pieds, pousse au-dessus de la tête.')),
  E('face-pull-elastique', tr('Face pull élastique'), 'epaules', 'elastique', 'iso', tr('Élastique fixé à hauteur du visage, coudes hauts.')),
  E('ytw', tr('Y-T-W au sol'), 'epaules', 'poids', 'iso', tr('Allongé sur le ventre, dessine Y, T puis W avec les bras.')),
  // Biceps
  E('curl-barre', tr('Curl barre'), 'biceps', 'barre', 'iso', tr('Coudes fixes le long du corps, pas d’élan.')),
  E('curl-halteres', tr('Curl haltères'), 'biceps', 'halteres', 'iso', tr('Tourne la paume vers le haut en montant.')),
  E('curl-marteau', tr('Curl marteau'), 'biceps', 'halteres', 'iso', tr('Pouces vers le haut, montée contrôlée.')),
  E('curl-poulie', tr('Curl à la poulie'), 'biceps', 'poulie', 'iso', tr('Tension constante, serre en haut.')),
  E('curl-incline', tr('Curl incliné'), 'biceps', 'halteres', 'iso', tr('Banc incliné, bras qui pendent derrière le buste.')),
  E('curl-elastique', tr('Curl élastique'), 'biceps', 'elastique', 'iso', tr('Pieds sur l’élastique, coudes collés.')),
  E('tractions-supination', tr('Tractions supination'), 'biceps', 'poids', 'poly', tr('Paumes vers toi, menton au-dessus de la barre.')),
  // Triceps
  E('dips', tr('Dips'), 'triceps', 'poids', 'poly', tr('Buste droit, descends jusqu’à 90° aux coudes.')),
  E('dips-banc', tr('Dips sur banc'), 'triceps', 'poids', 'poly', tr('Mains sur un banc derrière toi, coudes vers l’arrière.')),
  E('barre-front', tr('Barre au front'), 'triceps', 'barre', 'iso', tr('Coudes fixes, la barre descend vers le front.')),
  E('extension-poulie', tr('Extension à la poulie'), 'triceps', 'poulie', 'iso', tr('Coudes collés, pousse jusqu’à bras tendus.')),
  E('extension-haltere', tr('Extension nuque haltère'), 'triceps', 'halteres', 'iso', tr('Haltère derrière la tête, coudes vers le plafond.')),
  E('dc-serre', tr('Développé couché prise serrée'), 'triceps', 'barre', 'poly', tr('Mains à largeur d’épaules, coudes près du corps.')),
  E('pompes-diamant', tr('Pompes diamant'), 'triceps', 'poids', 'poly', tr('Mains en losange sous la poitrine.')),
  E('kickback-elastique', tr('Kickback élastique'), 'triceps', 'elastique', 'iso', tr('Buste penché, tends le bras vers l’arrière.')),
  // Quadriceps
  E('squat', tr('Squat'), 'quadriceps', 'barre', 'poly', tr('Pieds largeur d’épaules, descends en gardant le dos droit.')),
  E('squat-goblet', tr('Squat goblet'), 'quadriceps', 'halteres', 'poly', tr('Haltère contre la poitrine, coudes entre les genoux.')),
  E('presse', tr('Presse à cuisses'), 'quadriceps', 'machine', 'poly', tr('Descends jusqu’à 90° sans décoller le bassin.')),
  E('fentes', tr('Fentes marchées'), 'quadriceps', 'halteres', 'poly', tr('Grand pas, genou arrière qui frôle le sol.')),
  E('squat-bulgare', tr('Squat bulgare'), 'quadriceps', 'halteres', 'poly', tr('Pied arrière sur un banc, buste légèrement penché.')),
  E('leg-extension', tr('Leg extension'), 'quadriceps', 'machine', 'iso', tr('Tends complètement et marque une pause en haut.')),
  E('squat-poids', tr('Squat au poids du corps'), 'quadriceps', 'poids', 'poly', tr('Bras devant toi, descends sous les genoux si tu peux.')),
  E('fentes-poids', tr('Fentes alternées'), 'quadriceps', 'poids', 'poly', tr('Buste droit, pousse sur le talon avant pour remonter.')),
  E('squat-kettlebell', tr('Squat kettlebell'), 'quadriceps', 'kettlebell', 'poly', tr('Kettlebell contre la poitrine, talons au sol.')),
  // Ischios
  E('sdt-roumain', tr('Soulevé de terre roumain'), 'ischios', 'barre', 'poly', tr('Jambes presque tendues, hanches vers l’arrière.')),
  E('sdt-roumain-halteres', tr('Roumain haltères'), 'ischios', 'halteres', 'poly', tr('Haltères qui glissent le long des cuisses, dos plat.')),
  E('leg-curl', tr('Leg curl'), 'ischios', 'machine', 'iso', tr('Ramène les talons vers les fesses, redescends lentement.')),
  E('good-morning', tr('Good morning'), 'ischios', 'barre', 'poly', tr('Barre sur les épaules, penche le buste dos droit.')),
  E('swing', tr('Kettlebell swing'), 'ischios', 'kettlebell', 'poly', tr('Coup de hanches, les bras ne font que guider.')),
  E('pont-une-jambe', tr('Pont fessier une jambe'), 'ischios', 'poids', 'iso', tr('Pousse sur le talon, bassin bien aligné.')),
  E('nordic', tr('Nordic curl'), 'ischios', 'poids', 'iso', tr('Pieds bloqués, descends le plus lentement possible.')),
  // Fessiers
  E('hip-thrust', tr('Hip thrust'), 'fessiers', 'barre', 'poly', tr('Dos sur un banc, serre les fessiers en haut.')),
  E('hip-thrust-haltere', tr('Hip thrust haltère'), 'fessiers', 'halteres', 'poly', tr('Haltère sur les hanches, pause d’une seconde en haut.')),
  E('pont-fessier', tr('Pont fessier'), 'fessiers', 'poids', 'iso', tr('Allongé, monte le bassin en serrant les fessiers.')),
  E('abduction', tr('Abduction machine'), 'fessiers', 'machine', 'iso', tr('Ouvre les jambes en contrôlant le retour.')),
  E('kickback-poulie', tr('Kickback à la poulie'), 'fessiers', 'poulie', 'iso', tr('Jambe tendue vers l’arrière, sans cambrer.')),
  E('marche-laterale', tr('Marche latérale élastique'), 'fessiers', 'elastique', 'iso', tr('Élastique aux genoux, petits pas sur le côté.')),
  // Mollets
  E('mollets-debout', tr('Mollets debout'), 'mollets', 'machine', 'iso', tr('Monte sur la pointe des pieds, pause en haut.')),
  E('mollets-halteres', tr('Mollets haltères'), 'mollets', 'halteres', 'iso', tr('Sur une marche, amplitude complète.')),
  E('mollets-poids', tr('Mollets sur une marche'), 'mollets', 'poids', 'iso', tr('Une jambe à la fois si c’est trop facile.')),
  // Abdos
  E('gainage', tr('Gainage'), 'abdos', 'poids', 'iso', tr('Coudes sous les épaules, corps droit, respire.'), true),
  E('gainage-lateral', tr('Gainage latéral'), 'abdos', 'poids', 'iso', tr('Hanches hautes, alterne les côtés.'), true),
  E('crunch', tr('Crunch'), 'abdos', 'poids', 'iso', tr('Enroule le haut du dos, sans tirer sur la nuque.')),
  E('releve-jambes', tr('Relevé de jambes'), 'abdos', 'poids', 'iso', tr('Suspendu ou allongé, monte les jambes sans élan.')),
  E('crunch-poulie', tr('Crunch à la poulie'), 'abdos', 'poulie', 'iso', tr('À genoux, enroule le buste vers le sol.')),
  E('russian-twist', tr('Russian twist'), 'abdos', 'poids', 'iso', tr('Pieds décollés, tourne les épaules de chaque côté.')),
  E('mountain-climbers', tr('Mountain climbers'), 'abdos', 'poids', 'iso', tr('En planche, ramène les genoux vite et alterné.'), true),
  // Cardio
  E('velo', tr('Vélo'), 'cardio', 'machine', 'iso', tr('Rythme où tu peux encore parler.'), true),
  E('rameur', tr('Rameur'), 'cardio', 'machine', 'iso', tr('Jambes, puis buste, puis bras.'), true),
  E('burpees', tr('Burpees'), 'cardio', 'poids', 'iso', tr('Pompe, saut, et on recommence à ton rythme.'), true),
  E('corde', tr('Corde à sauter'), 'cardio', 'poids', 'iso', tr('Petits sauts sur l’avant des pieds.'), true),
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
    name: tr('Full body'),
    perWeek: [1, 2, 3],
    description: tr('Tout le corps à chaque séance. Idéal pour débuter ou avec peu de temps.'),
    days: [
      { name: tr('Full body A'), slots: [P('quadriceps'), P('pecs'), P('dos'), P('epaules'), I('ischios'), I('abdos')] },
      { name: tr('Full body B'), slots: [P('ischios'), P('dos'), P('pecs'), P('quadriceps'), I('biceps'), I('triceps'), I('abdos')] },
    ],
  },
  {
    id: 'haut-bas',
    name: tr('Haut / Bas'),
    perWeek: [4],
    description: tr('Haut du corps, puis jambes, deux fois par semaine. Bon équilibre volume et récupération.'),
    days: [
      { name: tr('Haut A'), slots: [P('pecs'), P('dos'), P('epaules'), P('dos'), I('biceps'), I('triceps')] },
      { name: tr('Bas A'), slots: [P('quadriceps'), P('ischios'), P('fessiers'), I('quadriceps'), I('mollets'), I('abdos')] },
      { name: tr('Haut B'), slots: [P('dos'), P('pecs'), I('epaules'), I('pecs'), I('biceps'), I('triceps')] },
      { name: tr('Bas B'), slots: [P('ischios'), P('quadriceps'), P('fessiers'), I('ischios'), I('mollets'), I('abdos')] },
    ],
  },
  {
    id: 'ppl',
    name: tr('Push / Pull / Legs'),
    perWeek: [3, 6],
    description: tr('Poussée (pecs, épaules, triceps), tirage (dos, biceps), jambes. Le grand classique.'),
    days: [
      { name: tr('Push'), slots: [P('pecs'), P('epaules'), P('pecs'), I('epaules'), I('triceps'), I('triceps')] },
      { name: tr('Pull'), slots: [P('dos'), P('dos'), P('dos'), I('epaules'), I('biceps'), I('biceps')] },
      { name: tr('Legs'), slots: [P('quadriceps'), P('ischios'), P('quadriceps'), I('ischios'), I('mollets'), I('abdos')] },
    ],
  },
  {
    id: 'ppl-hb',
    name: tr('PPL + Haut / Bas'),
    perWeek: [5],
    description: tr('Push, Pull, Legs, puis Haut et Bas : chaque muscle travaillé deux fois en 5 jours.'),
    days: [
      { name: tr('Push'), slots: [P('pecs'), P('epaules'), P('pecs'), I('epaules'), I('triceps')] },
      { name: tr('Pull'), slots: [P('dos'), P('dos'), I('epaules'), I('biceps'), I('biceps')] },
      { name: tr('Legs'), slots: [P('quadriceps'), P('ischios'), P('fessiers'), I('mollets'), I('abdos')] },
      { name: tr('Haut'), slots: [P('pecs'), P('dos'), P('epaules'), I('biceps'), I('triceps')] },
      { name: tr('Bas'), slots: [P('ischios'), P('quadriceps'), I('fessiers'), I('mollets'), I('abdos')] },
    ],
  },
  {
    id: 'arnold',
    name: tr('Arnold split'),
    perWeek: [3, 6],
    description: tr('Pecs et dos ensemble, épaules et bras, puis jambes. Pour les confirmés qui aiment le volume.'),
    days: [
      { name: tr('Pecs et dos'), slots: [P('pecs'), P('dos'), P('pecs'), P('dos'), I('pecs'), I('abdos')] },
      { name: tr('Épaules et bras'), slots: [P('epaules'), I('epaules'), I('epaules'), I('biceps'), I('triceps'), I('biceps'), I('triceps')] },
      { name: tr('Jambes'), slots: [P('quadriceps'), P('ischios'), P('quadriceps'), I('ischios'), I('mollets'), I('abdos')] },
    ],
  },
  {
    id: 'split-muscle',
    name: tr('Un muscle par jour'),
    perWeek: [5],
    description: tr('Pecs, dos, jambes, épaules, bras : une grosse séance par groupe musculaire.'),
    days: [
      { name: tr('Pectoraux'), slots: [P('pecs'), P('pecs'), P('pecs'), I('pecs'), I('triceps')] },
      { name: tr('Dos'), slots: [P('dos'), P('dos'), P('dos'), I('dos'), I('biceps')] },
      { name: tr('Jambes'), slots: [P('quadriceps'), P('ischios'), P('quadriceps'), P('fessiers'), I('mollets')] },
      { name: tr('Épaules'), slots: [P('epaules'), I('epaules'), I('epaules'), I('epaules'), I('abdos')] },
      { name: tr('Bras'), slots: [P('triceps'), I('biceps'), I('triceps'), I('biceps'), I('triceps'), I('biceps')] },
    ],
  },
  {
    id: 'cardio-renfo',
    name: tr('Cardio + renfo'),
    perWeek: [2, 3, 4],
    description: tr('Circuit corps entier et cardio. Pour la forme et l’endurance plutôt que la masse.'),
    days: [
      { name: tr('Circuit A'), slots: [P('quadriceps'), P('pecs'), P('dos'), I('abdos'), I('cardio'), I('cardio')] },
      { name: tr('Circuit B'), slots: [P('ischios'), P('epaules'), P('dos'), I('fessiers'), I('abdos'), I('cardio')] },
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
  if (ex.timed) return ex.muscle === 'cardio' ? { sets: 1, reps: lvl ? tr('12 min') : tr('8 min'), restSec: 60 } : { sets: 3, reps: [tr('30 s'), tr('45 s'), tr('60 s')][lvl], restSec: 45 };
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
