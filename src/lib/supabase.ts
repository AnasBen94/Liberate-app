import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** Sans variables d'environnement, l'appli tourne en mode local (tout reste sur l'appareil). */
export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        storage: Platform.OS === 'web' ? undefined : AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export const authProviders = {
  apple: process.env.EXPO_PUBLIC_AUTH_APPLE === '1',
  google: process.env.EXPO_PUBLIC_AUTH_GOOGLE === '1',
};

/** Envoie un code à 6 chiffres par e-mail (le modèle d'e-mail Supabase doit contenir {{ .Token }}). */
export async function sendEmailCode(email: string) {
  if (!supabase) return { ok: true as const, local: true };
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
  return error ? { ok: false as const, error: error.message } : { ok: true as const, local: false };
}

export async function verifyEmailCode(email: string, token: string) {
  if (!supabase) return { ok: true as const, userId: null };
  const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token: token.trim(), type: 'email' });
  if (error || !data.user) return { ok: false as const, error: error?.message ?? 'Code invalide' };
  return { ok: true as const, userId: data.user.id };
}

export async function signOut() {
  await supabase?.auth.signOut();
}
