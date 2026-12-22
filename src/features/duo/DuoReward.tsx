import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tap } from '@/lib/device';
import { DUO_BONUS_XP, DUO_WORDS, duoStreak, type DuoWord } from '@/lib/duo';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';
import { tr } from '@/i18n/tr';

import { DuoPics } from './DuoCard';

/**
 * Dans le coffre d'une quête à deux : où en est le duo, le mot de l'autre (visible seulement maintenant),
 * et la possibilité d'en laisser un.
 */
export function DuoReward({ duoId }: { duoId: string }) {
  const d = useApp((s) => s.duos.find((x) => x.id === duoId));
  const friend = useApp((s) => s.friends.find((f) => f.id === d?.friendId));
  const day = useApp((s) => s.day);
  const queueDuo = useApp((s) => s.queueDuo);
  const showStreaks = useApp((s) => s.settings.showStreaks);
  const [word, setWord] = useState<DuoWord | null>(null);
  if (!d || !friend) return null;
  const name = friend.prenom || friend.pseudo || tr('Ton ami');
  const both = d.friendToday;
  const n = duoStreak(both ? [...d.days, day] : d.days, day);
  return (
    <View style={st.box}>
      <View style={st.top}>
        <DuoPics friend={friend} size={44} ring={colors.inset} />
        <View style={{ flex: 1 }}>
          <Text style={st.title}>
            {both ? (showStreaks ? (n > 1 ? tr('{0} jours à deux', n) : tr('Premier jour à deux')) : tr('Faite à deux !')) : tr('Ta part est faite')}
          </Text>
          <Text style={st.sub}>
            {both ? tr('{0} et toi l’avez faite. +{1} XP chacun.', name, DUO_BONUS_XP) : tr('Votre série avancera quand {0} aura fait la sienne.', name)}
          </Text>
        </View>
      </View>
      {both && d.word ? (
        <View style={st.word} accessibilityLiveRegion="polite">
          <Text style={st.wordFrom}>{tr('Le mot de {0}', name)}</Text>
          <Text style={st.wordText}>« {DUO_WORDS[d.word]} »</Text>
        </View>
      ) : null}
      <Text style={st.sub} accessibilityLiveRegion="polite">{word ? tr('C’est noté. {0} le trouvera dans son coffre.', name) : tr('Laisse un mot dans le coffre de {0} :', name)}</Text>
      <View style={st.chips}>
        {(Object.keys(DUO_WORDS) as DuoWord[]).map((w) => (
          <Pressable
            key={w}
            accessibilityRole="button"
            accessibilityState={{ selected: w === word }}
            onPress={() => {
              tap();
              setWord(w);
              queueDuo(duoId, day, w);
            }}
            style={[st.chip, w === word && st.chipOn]}
          >
            <Text style={[st.chipText, w === word && { color: colors.onBrand }]}>{DUO_WORDS[w]}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  box: { backgroundColor: colors.inset, borderRadius: 24, padding: 16, gap: 12, marginTop: 16 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 23, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
  word: { backgroundColor: colors.brandSoft, borderRadius: 18, padding: 14, gap: 2 },
  wordFrom: { fontFamily: fonts.medium, fontSize: 13, color: colors.accentInk },
  wordText: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24, color: colors.accentInk },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, borderRadius: 999, backgroundColor: colors.sheet, paddingHorizontal: 14, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.dark },
  chipText: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
});
