import { checkBirthdate, splitBirthdate } from '@/lib/birthdate';
import { GOALS, MIN_AGE, STUDENT, isEmail, isTel } from '@/lib/profile';
import type { Profile } from '@/lib/types';
import { tr } from '@/i18n/tr';

export type StepKey =
  | 'welcome'
  | 'prenom'
  | 'source'
  | 'age'
  | 'genre'
  | 'activite'
  | 'ecole'
  | 'goals'
  | 'salle'
  | 'nutriMesures'
  | 'nutriBut'
  | 'nutriRegime'
  | 'sommeil'
  | 'apprendre'
  | 'liens'
  | 'fun'
  | 'moral'
  | 'blocages'
  | 'preuve'
  | 'sante'
  | 'notifs'
  | 'consent'
  | 'generation'
  | 'plan'
  | 'compte'
  | 'code';

export interface StepDef {
  key: StepKey;
  title?: string;
  subtitle?: string;
}

export const SOURCES = ['TikTok', 'Instagram', 'Un ami', 'App Store ou Google Play', 'YouTube', 'Autre'];
export const GENRES = ['Femme', 'Homme', 'Non-binaire', 'Je préfère ne pas dire'] as const;
export const ACTIVITES = [STUDENT, 'Salarié·e', 'Indépendant·e ou entrepreneur·e', "En recherche d'emploi", 'Autre'];
export const NIVEAUX_ETUDES = ['Lycée', 'BTS ou BUT', 'Licence', 'Master', 'École d\'ingé ou de commerce', 'Formation pro'];
export const ENSEIGNES = ['Basic-Fit', 'Fitness Park', 'On Air', 'Neoness', 'L\'Orange Bleue', 'Keep Cool', 'Je m\'entraîne chez moi'];
export const NIVEAUX_SPORT = ['Débutant', 'Intermédiaire', 'Confirmé'];
export const MATERIEL = ['Salle complète', 'Haltères à la maison', 'Poids du corps'];
export const REGIMES = ['Classique', 'Végétarien', 'Végan', 'Pescétarien', 'Halal', 'Sans porc', 'Sans gluten'];
export const ALLERGIES = ['Lactose', 'Gluten', 'Arachides', 'Fruits à coque', 'Œufs', 'Poisson', 'Crustacés', 'Soja'];
export const FREQ_MORAL = ['Chaque jour', '3 fois par semaine'];
export const BLOCAGES = [
  'Le manque de temps',
  'La motivation qui retombe',
  'La régularité',
  'Je ne sais pas par où commencer',
  'Trop de choses à gérer en même temps',
  'Le téléphone me prend trop de temps',
];

export function stepsFor(p: Profile, opts: { edit: boolean; needsCode: boolean; noWelcome?: boolean }): StepDef[] {
  const g = (id: string) => p.goals.includes(id as never);
  const s: StepDef[] = [];
  if (!opts.edit && !opts.noWelcome) s.push({ key: 'welcome' });
  s.push({ key: 'prenom', title: "Comment tu t'appelles ?", subtitle: "C'est comme ça que je t'appellerai." });
  if (!opts.edit) s.push({ key: 'source', title: 'Comment tu as connu Liberate ?', subtitle: 'Ça nous aide à savoir où te parler.' });
  s.push({ key: 'age', title: 'Ta date de naissance', subtitle: 'Pour adapter tes objectifs de sport et de sommeil. Elle reste privée.' });
  s.push({ key: 'genre', title: 'Tu es…', subtitle: 'Ça sert à estimer tes besoins en calories.' });
  s.push({ key: 'activite', title: 'Tu fais quoi dans la vie ?', subtitle: 'Deux choix maximum, par exemple si tu travailles pendant tes études.' });
  if (p.activites.includes(STUDENT)) s.push({ key: 'ecole', title: 'Ton école', subtitle: "Je cale tes quêtes d'apprentissage autour de tes cours." });
  s.push({ key: 'goals', title: 'Tes objectifs', subtitle: "Choisis-en jusqu'à 3 pour commencer. Tu pourras en ajouter ensuite." });
  if (g('salle')) s.push({ key: 'salle', title: 'Ta salle', subtitle: 'Je te rappelle tes séances au bon moment.' });
  if (g('nutri')) {
    s.push({ key: 'nutriMesures', title: 'Ta taille et ton poids', subtitle: 'Pour calculer tes besoins. Personne d’autre ne les voit.' });
    s.push({ key: 'nutriBut', title: 'Ton but', subtitle: 'On avance à un rythme qui tient sur la durée.' });
    s.push({ key: 'nutriRegime', title: 'Ton alimentation', subtitle: 'Pour que tes repas proposés te ressemblent.' });
  }
  if (g('sommeil')) s.push({ key: 'sommeil', title: 'Ton sommeil', subtitle: 'Je calcule ton heure de coucher idéale.' });
  if (g('apprendre')) s.push({ key: 'apprendre', title: 'Ce que tu veux apprendre', subtitle: 'Un peu chaque jour vaut mieux que beaucoup une fois.' });
  if (g('famille') || g('amis') || g('couple')) s.push({ key: 'liens', title: 'Tes proches', subtitle: 'À quel rythme tu veux les voir ou les appeler ?' });
  if (g('sortir') || g('ecran')) s.push({ key: 'fun', title: 'Ton temps libre', subtitle: 'Des cibles simples pour vivre plus, scroller moins.' });
  if (g('moral')) s.push({ key: 'moral', title: 'Ton moral', subtitle: 'À quelle fréquence je te demande comment tu vas ?' });
  s.push({ key: 'blocages', title: "Qu'est-ce qui t'a bloqué jusqu'ici ?", subtitle: 'Ton coach en tiendra compte. Plusieurs réponses possibles.' });
  if (!opts.edit) {
    s.push({ key: 'preuve' });
    s.push({ key: 'sante' });
    s.push({ key: 'notifs' });
    s.push({ key: 'consent', title: 'Tes données', subtitle: 'Tu gardes la main, et tu peux changer d’avis à tout moment.' });
    s.push({ key: 'generation' });
  }
  s.push({ key: 'plan' });
  if (!opts.edit) {
    s.push({ key: 'compte', title: 'Crée ton compte', subtitle: 'Pour retrouver ta progression sur tous tes appareils.' });
    if (opts.needsCode) s.push({ key: 'code', title: 'Vérifie ton mail', subtitle: 'Entre le code à 6 chiffres que tu viens de recevoir.' });
  }
  return s;
}

/** Message d'erreur à afficher (ou null), et validité de l'étape. */
export function validate(
  key: StepKey,
  p: Profile,
  extra: { code: string; birth?: { day: string; month: string; year: string } },
): { ok: boolean; error: string | null } {
  const n = p.nutrition;
  switch (key) {
    case 'prenom':
      return { ok: p.prenom.trim().length > 0, error: null };
    case 'source':
      return { ok: !!p.source, error: null };
    case 'age': {
      // On demande la date de naissance : l'âge en est déduit.
      const b = extra.birth ?? splitBirthdate(p.naissance);
      const r = checkBirthdate(b.day, b.month, b.year);
      if (r.ok) return { ok: true, error: null };
      if (r.error === 'incomplete') return { ok: false, error: null };
      if (r.error === 'young') return { ok: false, error: tr('Liberate est accessible à partir de {0} ans.', MIN_AGE) };
      return { ok: false, error: tr('Cette date n’existe pas. Vérifie le jour, le mois et l’année.') };
    }
    case 'genre':
      return { ok: !!p.genre, error: null };
    case 'activite':
      return { ok: p.activites.length > 0, error: null };
    case 'ecole':
      return { ok: p.ecole.trim().length > 1 && !!p.niveauEtudes, error: null };
    case 'goals':
      return { ok: p.goals.length > 0, error: null };
    case 'salle':
      return { ok: p.salle.nom.trim().length > 1 && !!p.salle.niveau && !!p.salle.materiel, error: null };
    case 'nutriMesures': {
      const t = n.tailleCm, w = n.poidsKg;
      if (t == null || w == null) return { ok: false, error: null };
      if (t < 120 || t > 230) return { ok: false, error: tr('Vérifie ta taille (en centimètres).') };
      if (w < 30 || w > 300) return { ok: false, error: tr('Vérifie ton poids (en kilos).') };
      return { ok: true, error: null };
    }
    case 'nutriBut': {
      if (n.but === 'garder') return { ok: true, error: null };
      const w = n.poidsKg ?? 0, c = n.poidsCibleKg, t = (n.tailleCm ?? 170) / 100;
      if (c == null) return { ok: false, error: null };
      if (n.but === 'perdre') {
        const min = Math.ceil(18.5 * t * t);
        if (c >= w) return { ok: false, error: tr('Ton poids visé doit être sous ton poids actuel.') };
        if (c < min) return { ok: false, error: tr('Ce poids serait trop bas pour ta taille. Vise au moins {0} kg.', min) };
      }
      if (n.but === 'muscle' && c <= w) return { ok: false, error: tr('Ton poids visé doit être au-dessus de ton poids actuel.') };
      return { ok: true, error: null };
    }
    case 'apprendre':
      return { ok: p.apprentissage.sujet.trim().length > 1, error: null };
    case 'consent':
      return { ok: p.consent.cgu, error: null };
    case 'compte': {
      if (!p.email) return { ok: false, error: null };
      if (!isEmail(p.email)) return { ok: false, error: tr('Cette adresse mail n\'a pas l\'air complète.') };
      if (!isTel(p.tel)) return { ok: false, error: tr('Ce numéro ne semble pas valide.') };
      return { ok: true, error: null };
    }
    case 'code':
      return { ok: /^\d{6}$/.test(extra.code.trim()), error: null };
    default:
      return { ok: true, error: null };
  }
}

export const goalsByDomain = () => {
  const out: Record<string, typeof GOALS> = {};
  for (const g of GOALS) (out[g.domain] ??= []).push(g);
  return out;
};
