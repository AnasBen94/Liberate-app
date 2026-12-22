import { duoQuest, type Duo } from './duo';
import { IRL_XP, type Plan as IrlPlan } from './irl';
import { weekPlan, weekdayOf, type Program, type Timetable } from './organizer';
import { fmtHours, fmtTime, STUDENT } from './profile';
import type { GoalId, Plan, Profile, Quest } from './types';
import { tr } from '@/i18n/tr';

/**
 * Quêtes du jour. Version socle : règles déterministes à partir des objectifs et du plan.
 * Le coach IA (Edge Function) remplacera ce générateur sans changer le format `Quest`.
 */

export interface Docs {
  program?: Program | null;
  timetable?: Timetable | null;
  /** Quêtes à deux en cours. */
  duos?: Duo[];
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
          title: today.session.name === 'Séance' ? tr('Séance de salle') : today.session.name,
          detail: `${p.salle.nom || tr('Salle')} · ${fmtTime(today.session.at)}${first ? tr(' · on commence par {0}', first.name) : ''}`,
          xp: 40,
          coachDone: tr('Belle séance. Vise une bonne source de protéines au dîner ce soir.'),
        };
      }
      return {
        id: 'gym',
        domain: 'corps',
        title: tr('Récupération active : 20 min de marche'),
        detail: tr('Pas de séance prévue aujourd’hui dans ton planning'),
        xp: 15,
        coachDone: tr('La récupération fait partie du programme. Demain, on repart.'),
      };
    }
    return {
      id: 'gym',
      domain: 'corps',
      title: p.salle.niveau === 'Débutant' ? tr('Séance découverte, 40 min') : tr('Séance haut du corps'),
      detail: tr('{0} · objectif {1} séance{2} par semaine', p.salle.nom || tr('Salle'), plan.seances, plan.seances > 1 ? 's' : ''),
      xp: 40,
      coachDone: tr('Belle séance. Vise une bonne source de protéines au dîner ce soir.'),
    };
  },
  nutri: () => ({
    id: 'meal',
    domain: 'corps',
    title: tr('Note ton prochain repas'),
    detail: tr('Calories · une photo ou un ajout rapide'),
    xp: 10,
    coachDone: tr('Noté. Plus tu notes, plus tes objectifs deviennent précis.'),
  }),
  sommeil: (_p, plan) => ({
    id: 'sleep',
    domain: 'corps',
    title: tr('Au lit avant {0}', fmtTime(plan.coucher)),
    detail: tr('Sommeil · objectif {0} par nuit', fmtHours(plan.sommeilH)),
    xp: 20,
    coachDone: tr('Écrans coupés. Demain, on vise le même horaire.'),
  }),
  apprendre: (p, plan) => ({
    id: 'learn',
    domain: 'esprit',
    title: tr('{0} min de {1}', plan.apprendreMin, p.apprentissage.sujet || tr('révisions')),
    detail: tr('Apprentissage{0}', p.activites.includes(STUDENT) && p.ecole ? ' · ' + p.ecole : ''),
    xp: 25,
    coachDone: tr('C\'est fait. Demain, on passe à la suite.'),
  }),
  moral: () => ({
    id: 'mood',
    domain: 'esprit',
    title: tr('Comment tu te sens ?'),
    detail: tr('Moral · 30 secondes'),
    xp: 10,
    coachDone: tr('Merci de l\'avoir noté. Je garde un œil sur ta semaine.'),
  }),
  famille: (p) => ({
    id: 'family',
    domain: 'liens',
    title: tr('Appelle un proche de ta famille'),
    detail: tr('Famille · ton objectif : un appel tous les {0} jours', p.liens.familleJours),
    xp: 30,
    coachDone: tr('Un lien entretenu. Je te le rappellerai au bon moment.'),
  }),
  amis: () => ({
    id: 'friend',
    domain: 'liens',
    title: tr('Écris à un ami perdu de vue'),
    detail: tr('Amis · propose un moment ensemble'),
    xp: 15,
    coachDone: tr('Message envoyé. Fixe une date tant que vous êtes motivés.'),
  }),
  couple: () => ({
    id: 'couple',
    domain: 'liens',
    title: tr('Propose une soirée à deux'),
    detail: tr('Couple · un dîner sans téléphone cette semaine'),
    xp: 25,
    coachDone: tr('Belle idée. Je te le rappelle le jour J.'),
  }),
  sortir: () => ({
    id: 'outing',
    domain: 'fun',
    title: tr('Teste un endroit nouveau'),
    detail: tr('Fun · un café ou un parc à moins de 15 min'),
    xp: 20,
    coachDone: tr('Un lieu de plus dans ta vie. C\'était comment ?'),
  }),
  ecran: (p) => ({
    id: 'screen',
    domain: 'fun',
    title: tr('1 h sans téléphone'),
    detail: tr('Déconnexion · objectif {0} d\'écran max par jour', fmtHours(p.fun.ecranMaxH)),
    xp: 20,
    coachDone: tr('Une heure rien qu\'à toi. Tu en as fait quoi ?'),
  }),
};

const FILLERS: GoalId[] = ['moral', 'sortir', 'apprendre', 'salle'];

/** Quête IRL : un plan du jour avec des amis, validé sur place. */
export const irlQuest = (pl: IrlPlan): Quest => ({
  id: `irl-${pl.id}`,
  domain: 'fun',
  title: pl.title,
  detail: tr('IRL · {0} à {1}{2}', pl.venue, fmtTime(pl.time), pl.friends.length ? ' avec ' + pl.friends.join(', ') : ''),
  xp: IRL_XP,
  coachDone: tr('C\'est ça, la vraie vie. Ce moment compte plus que n\'importe quel écran.'),
});

export function questsFor(p: Profile, plan: Plan, todayPlans: IrlPlan[] = [], docs: Docs = {}): Quest[] {
  const ids: GoalId[] = [...p.goals];
  for (const f of FILLERS) {
    if (ids.length >= 4) break;
    if (!ids.includes(f)) ids.push(f);
  }
  const duos = (docs.duos ?? []).filter((d) => d.status === 'active');
  return [...todayPlans.map(irlQuest), ...duos.map(duoQuest), ...ids.map((g) => byGoal[g](p, plan, docs))];
}

const START_MSG: Record<string, string> = {
  student_worker: tr('Je les ai calées entre tes cours et ton travail.'),
  student: tr('Je les ai calées autour de tes cours.'),
  worker: tr('Je les ai calées autour de tes horaires de travail.'),
  freelance: tr('Je les ai calées entre tes rendez-vous.'),
  seeker: tr('Elles t\'aident à garder un bon rythme.'),
};

export function welcomeCoach(p: Profile, count: number) {
  const a = p.activites;
  const st = a.includes(STUDENT);
  const wk = a.includes('Salarié·e');
  const fl = a.includes('Indépendant·e ou entrepreneur·e');
  const key = st && (wk || fl) ? 'student_worker' : st ? 'student' : wk ? 'worker' : fl ? 'freelance' : a.includes("En recherche d'emploi") ? 'seeker' : '';
  return tr('Salut {0} ! J\'ai préparé {1} quêtes pour aujourd\'hui, en commençant par tes objectifs.{2} Valide la première quand c\'est fait.', p.prenom, count, key ? ' ' + START_MSG[key] : '');
}
