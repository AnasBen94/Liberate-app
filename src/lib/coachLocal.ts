/** Coach local, sans serveur : règles simples et sûres, utilisé pour l'aperçu et en secours. */
import { freeSlot, weekPlan, weekSummary, weekdayOf, type Program, type Timetable } from './organizer';
import { fmtTime } from './profile';
import { tr } from '@/i18n/tr';

export interface CoachContext {
  prenom: string;
  goals: string[];
  activites: string[];
  ecole?: string;
  salle?: string;
  plan?: unknown;
  quetesDuJour: string[];
  semaine?: string;
}

const CRISIS = /(suicid|me tuer|en finir|plus envie de vivre|me faire du mal|me scarifier)/i;
const ED = /(vomir|me faire vomir|ne plus manger|arr[eê]ter de manger|purge|laxatif)/i;

export function localCoach(text: string, ctx: CoachContext, docs: { program: Program | null; timetable: Timetable | null; seances: number }): string {
  const t = text.toLowerCase();
  if (CRISIS.test(t)) {
    return tr('Merci de me le dire, ce que tu ressens compte. Tu n\'as pas à traverser ça seul. Appelle le 3114, c\'est gratuit et ouvert 24 h/24, ou le 112 si tu es en danger maintenant. Et si tu peux, écris à quelqu\'un de confiance tout de suite.');
  }
  if (ED.test(t)) {
    return tr('Je préfère être honnête : ce que tu décris peut faire du mal à ton corps. Je peux masquer les calories dans l\'appli si ça t\'aide. Et ça vaut vraiment le coup d\'en parler à un médecin ou à un professionnel, tu mérites d\'être accompagné.');
  }
  const week = weekPlan({ program: docs.program, timetable: docs.timetable, seances: docs.seances });
  if (/semaine|organis|planning|planifi/.test(t)) {
    if (!docs.timetable && !docs.program) {
      return tr('Envoie-moi ton emploi du temps et ton programme de muscu (photo ou PDF, avec le trombone), et je te cale tes séances dans tes créneaux libres.');
    }
    return tr('Voici ta semaine :\n{0}\n\nJ\'ai évité les jours consécutifs et gardé 30 minutes de trajet autour de tes cours.', weekSummary(week));
  }
  if (/s[eé]ance|salle|muscu|entra[iî]n/.test(t)) {
    const today = week.find((w) => w.day === weekdayOf());
    if (today?.session) {
      const ex = today.session.exercises.slice(0, 3).map((e) => `${e.name}${e.sets ? ` ${e.sets}×${e.reps ?? ''}` : ''}`).join(', ');
      return tr('Aujourd\'hui : {0} à {1}{2}.{3}', today.session.name, fmtTime(today.session.at), ctx.salle ? ` à ${ctx.salle}` : '', ex ? tr(' On commence par {0}.', ex) : '');
    }
    const slot = freeSlot(docs.timetable?.blocks ?? [], weekdayOf());
    return slot !== null
      ? tr('Pas de séance prévue aujourd\'hui. Si tu veux bouger, ton créneau libre est à {0} : 20 minutes de marche suffisent pour garder le rythme.', fmtTime(slot))
      : tr('Ta journée est pleine. Repose-toi, la récupération fait aussi partie du programme.');
  }
  if (/qu[eê]te|aujourd|journ[ée]e/.test(t)) {
    return ctx.quetesDuJour.length ? tr('Tes quêtes du jour : {0}. Commence par la plus courte, ça lance la machine.', ctx.quetesDuJour.join(' · ')) : tr('Tu as tout validé aujourd\'hui. Profite de ta soirée.');
  }
  return tr('Je peux lire ton programme de muscu ou ton emploi du temps (photo ou PDF) et organiser ta semaine. Tu peux aussi me demander « organise ma semaine » ou « c\'est quoi ma séance aujourd\'hui ? ».');
}
