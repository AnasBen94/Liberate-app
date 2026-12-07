import { IRL_XP, type Plan as IrlPlan } from './irl';
import { weekPlan, weekdayOf, type Program, type Timetable } from './organizer';
import { fmtHours, fmtTime, STUDENT } from './profile';
import type { GoalId, Plan, Profile, Quest } from './types';

/**
 * Quêtes du jour. Version socle : règles déterministes à partir des objectifs et du plan.
 * Le coach IA (Edge Function) remplacera ce générateur sans changer le format `Quest`.
 */

export interface Docs {
  program?: Program | null;
  timetable?: Timetable | null;
}

const byGoal: Record<GoalId, (p: Profile, plan: Plan, docs: Docs) => Quest> = {
  salle: (p, plan, docs) => {
    // Avec un programme ou un emploi du temps importé, la séance du jour vient du planning.
    if (docs.program || docs.timetable) {
      const today = weekPlan({ program: docs.program, timetable: docs.timetable, seances: plan.seances }).find((w) => w.day === weekdayOf());
      if (today?.session) {
        const first = today.session.exercises[0];
        return {
          id: 'gym',
          domain: 'corps',
          title: today.session.name === 'Séance' ? 'Séance de salle' : today.session.name,
          detail: `${p.salle.nom || 'Salle'} · ${fmtTime(today.session.at)}${first ? ` · on commence par ${first.name}` : ''}`,
          xp: 40,
          coachDone: 'Belle séance. Vise une bonne source de protéines au dîner ce soir.',
        };
      }
      return {
        id: 'gym',
        domain: 'corps',
        title: 'Récupération active : 20 min de marche',
        detail: 'Pas de séance prévue aujourd’hui dans ton planning',
        xp: 15,
        coachDone: 'La récupération fait partie du programme. Demain, on repart.',
      };
    }
    return {
      id: 'gym',
      domain: 'corps',
      title: p.salle.niveau === 'Débutant' ? 'Séance découverte, 40 min' : 'Séance haut du corps',
      detail: `${p.salle.nom || 'Salle'} · objectif ${plan.seances} séance${plan.seances > 1 ? 's' : ''} par semaine`,
      xp: 40,
      coachDone: 'Belle séance. Vise une bonne source de protéines au dîner ce soir.',
    };
  },
  nutri: () => ({
    id: 'meal',
    domain: 'corps',
    title: 'Note ton prochain repas',
    detail: 'Calories · une photo ou un ajout rapide',
    xp: 10,
    coachDone: 'Noté. Plus tu notes, plus tes objectifs deviennent précis.',
  }),
  sommeil: (_p, plan) => ({
    id: 'sleep',
    domain: 'corps',
    title: `Au lit avant ${fmtTime(plan.coucher)}`,
    detail: `Sommeil · objectif ${fmtHours(plan.sommeilH)} par nuit`,
    xp: 20,
    coachDone: 'Écrans coupés. Demain, on vise le même horaire.',
  }),
  apprendre: (p, plan) => ({
    id: 'learn',
    domain: 'esprit',
    title: `${plan.apprendreMin} min de ${p.apprentissage.sujet || 'révisions'}`,
    detail: `Apprentissage${p.activites.includes(STUDENT) && p.ecole ? ' · ' + p.ecole : ''}`,
    xp: 25,
    coachDone: "C'est fait. Demain, on passe à la suite.",
  }),
  moral: () => ({
    id: 'mood',
    domain: 'esprit',
    title: 'Comment tu te sens ?',
    detail: 'Moral · 30 secondes',
    xp: 10,
    coachDone: "Merci de l'avoir noté. Je garde un œil sur ta semaine.",
  }),
  famille: (p) => ({
    id: 'family',
    domain: 'liens',
    title: 'Appelle un proche de ta famille',
    detail: `Famille · ton objectif : un appel tous les ${p.liens.familleJours} jours`,
    xp: 30,
    coachDone: 'Un lien entretenu. Je te le rappellerai au bon moment.',
  }),
  amis: () => ({
    id: 'friend',
    domain: 'liens',
    title: "Écris à un ami que tu n'as pas vu depuis longtemps",
    detail: 'Amis · propose un moment ensemble',
    xp: 15,
    coachDone: 'Message envoyé. Fixe une date tant que vous êtes motivés.',
  }),
  couple: () => ({
    id: 'couple',
    domain: 'liens',
    title: 'Propose une soirée à deux',
    detail: 'Couple · un dîner sans téléphone cette semaine',
    xp: 25,
    coachDone: 'Belle idée. Je te le rappelle le jour J.',
  }),
  sortir: () => ({
    id: 'outing',
    domain: 'fun',
    title: 'Teste un endroit nouveau',
    detail: 'Fun · un café ou un parc à moins de 15 min',
    xp: 20,
    coachDone: "Un lieu de plus dans ta vie. C'était comment ?",
  }),
  ecran: (p) => ({
    id: 'screen',
    domain: 'fun',
    title: '1 h sans téléphone',
    detail: `Déconnexion · objectif ${fmtHours(p.fun.ecranMaxH)} d'écran max par jour`,
    xp: 20,
    coachDone: "Une heure rien qu'à toi. Tu en as fait quoi ?",
  }),
};

const FILLERS: GoalId[] = ['moral', 'sortir', 'apprendre', 'salle'];

/** Quête IRL : un plan du jour avec des amis, validé sur place. */
export const irlQuest = (pl: IrlPlan): Quest => ({
  id: `irl-${pl.id}`,
  domain: 'fun',
  title: pl.title,
  detail: `IRL · ${pl.venue} à ${fmtTime(pl.time)}${pl.friends.length ? ' avec ' + pl.friends.join(', ') : ''}`,
  xp: IRL_XP,
  coachDone: "C'est ça, la vraie vie. Ce moment compte plus que n'importe quel écran.",
});

export function questsFor(p: Profile, plan: Plan, todayPlans: IrlPlan[] = [], docs: Docs = {}): Quest[] {
  const ids: GoalId[] = [...p.goals];
  for (const f of FILLERS) {
    if (ids.length >= 4) break;
    if (!ids.includes(f)) ids.push(f);
  }
  return [...todayPlans.map(irlQuest), ...ids.map((g) => byGoal[g](p, plan, docs))];
}

const START_MSG: Record<string, string> = {
  student_worker: 'Je les ai calées entre tes cours et ton travail.',
  student: 'Je les ai calées autour de tes cours.',
  worker: 'Je les ai calées autour de tes horaires de travail.',
  freelance: 'Je les ai calées entre tes rendez-vous.',
  seeker: "Elles t'aident à garder un bon rythme.",
};

export function welcomeCoach(p: Profile, count: number) {
  const a = p.activites;
  const st = a.includes(STUDENT);
  const wk = a.includes('Salarié·e');
  const fl = a.includes('Indépendant·e ou entrepreneur·e');
  const key = st && (wk || fl) ? 'student_worker' : st ? 'student' : wk ? 'worker' : fl ? 'freelance' : a.includes("En recherche d'emploi") ? 'seeker' : '';
  return `Salut ${p.prenom} ! J'ai préparé ${count} quêtes pour aujourd'hui, en commençant par tes objectifs.${key ? ' ' + START_MSG[key] : ''} Valide la première quand c'est fait.`;
}
