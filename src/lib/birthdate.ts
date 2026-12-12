import { MIN_AGE } from './profile';

export const MAX_AGE = 110;

const pad = (n: number) => String(n).padStart(2, '0');

/** Âge révolu à une date donnée (par défaut aujourd'hui), à partir d'une date AAAA-MM-JJ. */
export function ageFrom(iso: string, today = new Date()): number {
  const [y, m, d] = iso.split('-').map(Number);
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age -= 1;
  return age;
}

export type BirthdateError = 'incomplete' | 'invalid' | 'young' | 'old';

/**
 * Vérifie une date de naissance saisie en trois champs (jour, mois, année).
 * Renvoie la date au format AAAA-MM-JJ et l'âge, ou la raison du refus.
 */
export function checkBirthdate(day: string, month: string, year: string, today = new Date()):
  | { ok: true; iso: string; age: number }
  | { ok: false; error: BirthdateError } {
  if (!day || !month || year.length < 4) return { ok: false, error: 'incomplete' };
  const d = Number(day), m = Number(month), y = Number(year);
  if (![d, m, y].every(Number.isInteger)) return { ok: false, error: 'invalid' };
  const date = new Date(y, m - 1, d);
  if (m < 1 || m > 12 || date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return { ok: false, error: 'invalid' };
  if (date > today) return { ok: false, error: 'invalid' };
  const iso = `${y}-${pad(m)}-${pad(d)}`;
  const age = ageFrom(iso, today);
  if (age < MIN_AGE) return { ok: false, error: 'young' };
  if (age > MAX_AGE) return { ok: false, error: 'old' };
  return { ok: true, iso, age };
}

/** Découpe une date AAAA-MM-JJ en champs pour les pré-remplir. */
export function splitBirthdate(iso: string | null): { day: string; month: string; year: string } {
  if (!iso) return { day: '', month: '', year: '' };
  const [y, m, d] = iso.split('-');
  return { day: d ?? '', month: m ?? '', year: y ?? '' };
}
