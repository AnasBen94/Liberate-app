import { Redirect } from 'expo-router';

import { paywallEnabled } from '@/lib/purchases';
import { useApp } from '@/store/app';

export default function Index() {
  const onboarded = useApp((s) => s.onboarded);
  const paywallSeen = useApp((s) => s.paywallSeen);
  if (!onboarded) return <Redirect href="/intro" />;
  if (!paywallSeen && paywallEnabled) return <Redirect href="/paywall?from=onboarding" />;
  return <Redirect href="/(tabs)" />;
}
