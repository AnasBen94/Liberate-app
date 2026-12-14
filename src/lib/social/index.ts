import { useMemo } from 'react';

import { isSupabaseConfigured } from '@/lib/supabase';
import { isMinorProfile, useApp } from '@/store/app';

import { demoSocial, setDemoMinor } from './demo';
import { liveSocial } from './live';
import type { SocialApi } from './types';

export * from './format';
export * from './stories';
export * from './types';

/**
 * Le social s'allume en production seulement avec EXPO_PUBLIC_SOCIAL=1, une fois l'avis juridique
 * obtenu (voir le plan notifications, porte « Avant le social »). Sans serveur, l'aperçu montre une démo.
 */
export const socialEnabled = !isSupabaseConfigured || process.env.EXPO_PUBLIC_SOCIAL === '1';

let demo: SocialApi | null = null;

/** L'accès au social : démo sans serveur, Supabase sinon ; `null` tant qu'il n'y a pas de compte. */
export function useSocial(): SocialApi | null {
  const userId = useApp((s) => s.userId);
  const minor = useApp((s) => isMinorProfile(s.profile, new Date()));
  return useMemo(() => {
    if (!isSupabaseConfigured) {
      setDemoMinor(minor);
      return (demo ??= demoSocial());
    }
    return userId ? liveSocial(userId) : null;
  }, [userId, minor]);
}
