import type { Plan, Profile } from './types';

/**
 * Calcul du plan personnalisé.
 * - Métabolisme de base : formule de Mifflin-St Jeor.
 * - Dépense : facteur d'activité selon les séances par semaine.
 * - Garde-fous : rythme plafonné à 1 % du poids par semaine, plancher calorique par défaut.
 * Les planchers sont des valeurs de sécurité courantes, à faire valider par un diététicien.
 */

export const KCAL_PER_KG = 7700;
export const KCAL_FLOOR = { Femme: 1200, Homme: 1500, autre: 1350 } as const;
export const MAX_WEEKLY_LOSS_RATIO = 0.01; // 1 % du poids par semaine maximum
export const MUSCLE_SURPLUS = 250;

export function bmr(p: Pick<Profile, 'genre' | 'age'> & { poidsKg: number; tailleCm: number }) {
  const base = 10 * p.poidsKg + 6.25 * p.tailleCm - 5 * (p.age ?? 30);
  if (p.genre === 'Homme') return base + 5;
  if (p.genre === 'Femme') return base - 161;
  return base - 78; // moyenne des deux formules quand le genre n'est pas précisé
}

export function activityFactor(seancesParSemaine: number) {
  // 1,35 pour une vie plutôt sédentaire, +0,05 par séance, plafonné à 1,75.
  return Math.min(1.75, 1.35 + 0.05 * Math.max(0, seancesParSemaine));
}

export function kcalFloor(genre: Profile['genre']) {
  if (genre === 'Femme') return KCAL_FLOOR.Femme;
  if (genre === 'Homme') return KCAL_FLOOR.Homme;
  return KCAL_FLOOR.autre;
}

export function safeRythme(poidsKg: number, rythmeKg: number) {
  return Math.min(rythmeKg, Math.round(poidsKg * MAX_WEEKLY_LOSS_RATIO * 100) / 100);
}

/** Heure de coucher conseillée : lever − heures de sommeil − 15 min pour s'endormir. */
export function bedtime(leverMin: number, heures: number) {
  return (((leverMin - Math.round(heures * 60) - 15) % 1440) + 1440) % 1440;
}

export function buildPlan(p: Profile): Plan {
  const seances = p.goals.includes('salle') ? p.salle.seances : 1;
  const poids = p.nutrition.poidsKg ?? (p.genre === 'Femme' ? 62 : 75);
  const taille = p.nutrition.tailleCm ?? (p.genre === 'Femme' ? 165 : 177);
  const tdee = bmr({ genre: p.genre, age: p.age, poidsKg: poids, tailleCm: taille }) * activityFactor(seances);

  let kcal = tdee;
  let rythme = 0;
  if (p.goals.includes('nutri')) {
    if (p.nutrition.but === 'perdre') {
      rythme = safeRythme(poids, p.nutrition.rythmeKg);
      kcal = tdee - (rythme * KCAL_PER_KG) / 7;
    } else if (p.nutrition.but === 'muscle') {
      rythme = Math.min(p.nutrition.rythmeKg, 0.25);
      kcal = tdee + MUSCLE_SURPLUS;
    }
  }

  const floor = kcalFloor(p.genre);
  const kcalFloorApplied = kcal < floor;
  kcal = Math.round(Math.max(kcal, floor) / 10) * 10;

  const proteinesG = Math.round(poids * (p.nutrition.but === 'garder' ? 1.4 : 1.8));
  const lipidesG = Math.round(Math.max(poids * 0.8, (kcal * 0.25) / 9));
  const glucidesG = Math.max(0, Math.round((kcal - proteinesG * 4 - lipidesG * 9) / 4));

  return {
    kcal,
    proteinesG,
    glucidesG,
    lipidesG,
    eauMl: Math.round((poids * 33) / 50) * 50,
    kcalFloorApplied,
    rythmeKg: rythme,
    seances,
    sommeilH: p.sommeil.heures,
    coucher: bedtime(p.sommeil.lever, p.sommeil.heures),
    apprendreMin: p.apprentissage.minutes,
  };
}
