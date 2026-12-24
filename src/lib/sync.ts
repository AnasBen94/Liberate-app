import { supabase } from './supabase';
import { buildPlan } from './plan';
import { readLook, storedLook } from './memoji';
import { emptyProfile } from './profile';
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
      naissance: p.naissance,
      salle: p.salle,
      apprentissage: p.apprentissage,
      liens: p.liens,
      fun: p.fun,
      moral: p.moral,
      notifications: p.notifications,
      title: p.title ?? null,
    },
    tel: p.tel || null,
    color: p.color ?? 0,
    avatar: storedLook(p.picMode ?? (p.photo || p.photoPath ? 'photo' : 'initial'), p.memoji, p.atelier, p.portrait),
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

export interface RemoteAccount {
  profile: Profile;
  plan: Plan;
  progress: { xp: number; level: number; streak: number; badges: string[]; lastQuestDay: string | null } | null;
}

/**
 * Relit le profil, le plan et la progression d'un compte après connexion.
 * Renvoie null si le compte n'a encore rien enregistré (ou en mode local).
 */
export async function pullAccount(userId: string): Promise<RemoteAccount | null> {
  if (!supabase) return null;
  const [pr, pl, pg] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('plans').select('targets').eq('user_id', userId).maybeSingle(),
    supabase.from('progress').select('*').eq('user_id', userId).maybeSingle(),
  ]);
  log('pull:profiles', pr.error);
  if (!pr.data) return null;
  const row = pr.data as Record<string, any>;
  const prefs = (row.prefs ?? {}) as Record<string, any>;
  const base = emptyProfile();
  const look = readLook(row.avatar);
  const profile: Profile = {
    ...base,
    prenom: row.prenom ?? '',
    source: row.source ?? '',
    age: row.age ?? null,
    naissance: prefs.naissance ?? null,
    genre: row.genre ?? null,
    activites: row.activites ?? [],
    metier: row.metier ?? '',
    ecole: row.ecole ?? '',
    niveauEtudes: row.niveau_etudes ?? '',
    goals: row.goals ?? [],
    blocages: row.blocages ?? [],
    salle: { ...base.salle, ...(prefs.salle ?? {}) },
    apprentissage: { ...base.apprentissage, ...(prefs.apprentissage ?? {}) },
    liens: { ...base.liens, ...(prefs.liens ?? {}) },
    fun: { ...base.fun, ...(prefs.fun ?? {}) },
    moral: { ...base.moral, ...(prefs.moral ?? {}) },
    notifications: prefs.notifications ?? null,
    tel: row.tel ?? '',
    color: typeof row.color === 'number' ? row.color : 0,
    title: prefs.title ?? null,
    photoPath: row.photo_path ?? null,
    picMode: look.mode,
    memoji: look.memoji,
    portrait: look.portrait,
    avatarPath: row.avatar_path ?? null,
    atelier: look.atelier,
    consent: { cgu: !!row.consent_cgu_at, sante: !!row.consent_sante_at, date: row.consent_cgu_at ?? null },
  };
  if (profile.consent.sante) {
    const h = await supabase.from('health_profiles').select('*').eq('user_id', userId).maybeSingle();
    log('pull:health', h.error);
    const hp = h.data as Record<string, any> | null;
    if (hp) {
      profile.nutrition = {
        ...profile.nutrition,
        tailleCm: hp.taille_cm ?? null,
        poidsKg: hp.poids_kg ?? null,
        poidsCibleKg: hp.poids_cible_kg ?? null,
        but: hp.but ?? profile.nutrition.but,
        rythmeKg: hp.rythme_kg ?? profile.nutrition.rythmeKg,
        regime: hp.regime ?? profile.nutrition.regime,
        allergies: hp.allergies ?? [],
      };
      if (hp.sommeil) profile.sommeil = { ...profile.sommeil, ...hp.sommeil };
    }
  }
  const plan = (pl.data?.targets as Plan | undefined) ?? buildPlan(profile);
  const g = pg.data as Record<string, any> | null;
  return {
    profile,
    plan,
    progress: g ? { xp: g.xp ?? 0, level: g.level ?? 1, streak: g.streak ?? 0, badges: g.badges ?? [], lastQuestDay: g.last_quest_day ?? null } : null,
  };
}
