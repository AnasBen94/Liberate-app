import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/motion';
import { questTitle } from '@/features/welcome/content';
import { useI18n } from '@/i18n/useI18n';
import { tap } from '@/lib/device';
import type { Quest } from '@/lib/types';
import { colors, domainPastel, domains, fonts } from '@/theme';
import { tr } from '@/i18n/tr';

/**
 * « Ta prochaine action » : une seule chose à faire, mise en avant tout en haut de l'accueil
 * (comme la leçon du jour de Duolingo). « Une autre » propose la quête suivante sans rien valider.
 * Disparaît quand toutes les quêtes du jour sont faites.
 */
export function NextAction({ quests, done }: { quests: Quest[]; done: string[] }) {
  const { lang } = useI18n();
  const [skip, setSkip] = useState(0);
  const left = quests.filter((q) => !done.includes(q.id));
  if (!left.length) return null;
  const q = left[skip % left.length];
  const d = domains[q.domain];
  return (
    <View style={st.card} accessibilityRole="summary">
      <View style={st.top}>
        <Text style={st.kicker}>{tr('Ta prochaine action')}</Text>
        <View style={st.xp}>
          <Text style={st.xpText}>+{q.xp} XP</Text>
        </View>
      </View>
      <Text style={st.title} accessibilityRole="header">{questTitle(q, lang)}</Text>
      <View style={st.domain}>
        <View style={[st.dot, { backgroundColor: domainPastel[q.domain] }]} />
        <Text style={st.domainText}>{d.label}</Text>
      </View>
      <View style={st.row}>
        <PressableScale
          scaleTo={0.97}
          accessibilityRole="button"
          onPress={() => {
            tap();
            router.push({ pathname: '/quest/[id]', params: { id: q.id } });
          }}
          style={st.go}
        >
          <Text style={st.goText}>{tr('J\'y vais')}</Text>
        </PressableScale>
        {left.length > 1 ? (
          <PressableScale
            scaleTo={0.97}
            accessibilityRole="button"
            accessibilityLabel={tr('Proposer une autre quête')}
            onPress={() => {
              tap();
              setSkip((n) => n + 1);
            }}
            style={st.other}
          >
            <Text style={st.otherText}>{tr('Une autre')}</Text>
          </PressableScale>
        ) : null}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: colors.dark, borderRadius: 28, padding: 20, marginTop: 18, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.white },
  xp: { backgroundColor: 'rgba(33,23,74,0.2)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  xpText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, color: colors.white },
  domain: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  domainText: { fontFamily: fonts.medium, fontSize: 13, color: colors.white },
  row: { flexDirection: 'row', gap: 10, marginTop: 2 },
  go: { flex: 1, minHeight: 52, borderRadius: 999, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  goText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.onPastel },
  other: { minHeight: 52, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.32)', paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  otherText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
});
