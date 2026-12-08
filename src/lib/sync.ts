import { supabase } from './supabase';
import type { Plan, Profile } from './types';

/**
 * Synchronisation avec Supabase. Toutes les fonctions sont sans effet en mode local.
 * Les données santé (poids, taille, allergies, sommeil) ne partent sur le serveur
 * que si l'utilisateur a donné son accord explicite ; sinon elles restent sur l'appareil.
 */

const log = (where: string, error: unknown) => {
  if (error) console.warn(`[sync:${where}]`, error);
};

export async function pushProfile(userId: string, p: Profile, plan: Plan) {
  if (!supabase) return;
  const { error } = await supabase.from('profiles').upsert({
    id: userId,
    prenom: p.prenom,
    source: p.source,
    age: p.age,
    genre: p.genre,
    activites: p.activites,
    metier: p.metier,
    ecole: p.ecole,
    niveau_etudes: p.niveauEtudes,
    goals: p.goals,
    blocages: p.blocages,
    prefs: {
      salle: p.salle,
      apprentissage: p.apprentissage,
      liens: p.liens,
      fun: p.fun,
      moral: p.moral,
      notifications: p.notifications,
    },
    tel: p.tel || null,
    avatar: p.avatar ?? null,
    consent_cgu_at: p.consent.cgu ? p.consent.date : null,
    consent_sante_at: p.consent.sante ? p.consent.date : null,
  });
  log('profiles', error);

  const plan_ = await supabase.from('plans').upsert({ user_id: userId, targets: plan });
  log('plans', plan_.error);

  if (p.consent.sante) {
    const h = await supabase.from('health_profiles').upsert({
      user_id: userId,
      taille_cm: p.nutrition.tailleCm,
      poids_kg: p.nutrition.poidsKg,
      poids_cible_kg: p.nutrition.poidsCibleKg,
      but: p.nutrition.but,
      rythme_kg: p.nutrition.rythmeKg,
      regime: p.nutrition.regime,
      allergies: p.nutrition.allergies,
      sommeil: p.sommeil,
    });
    log('health_profiles', h.error);
  } else {
    const d = await supabase.from('health_profiles').delete().eq('user_id', userId);
    log('health_profiles:delete', d.error);
  }
}

export async function pushQuest(userId: string, day: string, questId: string, xp: number, progress: { xp: number; level: number; streak: number; badges: string[] }) {
  if (!supabase) return;
  const q = await supabase.from('quest_logs').upsert({ user_id: userId, day, quest_id: questId, xp }, { onConflict: 'user_id,day,quest_id' });
  log('quest_logs', q.error);
  const pr = await supabase.from('progress').upsert({
    user_id: userId,
    xp: progress.xp,
    level: progress.level,
    streak: progress.streak,
    last_quest_day: day,
    badges: progress.badges,
  });
  log('progress', pr.error);
}

export async function pushDocument(userId: string, kind: 'programme' | 'emploi-du-temps', data: unknown) {
  if (!supabase) return;
  const { error } = await supabase.from('user_documents').upsert({ user_id: userId, kind, data });
  log('user_documents', error);
}

export async function deleteDocument(userId: string, kind: 'programme' | 'emploi-du-temps') {
  if (!supabase) return;
  const { error } = await supabase.from('user_documents').delete().eq('user_id', userId).eq('kind', kind);
  log('user_documents:delete', error);
}

/** Supprime le compte et toutes les données (Edge Function `delete-account`). */
export async function deleteAccountRemote() {
  if (!supabase) return { ok: true };
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) return { ok: false, error: error.message };
  await supabase.auth.signOut();
  return { ok: true };
}
