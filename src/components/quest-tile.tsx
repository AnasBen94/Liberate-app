import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Glyph } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { Poster } from '@/components/outings';
import { MoodRow, QuestArt, useQuestArt } from '@/components/quest-art';
import { success, tap } from '@/lib/device';
import type { EventCategory } from '@/lib/irl';
import type { Quest } from '@/lib/types';
import { colors, domainPastel, domains, fonts } from '@/theme';
import { tr } from '@/i18n/tr';

/**
 * Carte pastel d'une quête : domaine, titre, détail, XP et rond blanc pour valider.
 * Sans `onDone`, la carte est un aperçu (premier lancement) : rien n'y est cliquable.
 */
export function QuestTile({
  q,
  tall,
  done = false,
  category = 'soiree',
  onDone,
  title,
  tag,
  showDetail = true,
}: {
  q: Quest;
  tall: boolean;
  done?: boolean;
  category?: EventCategory;
  onDone?: () => void;
  /** Titre et étiquette traduits (aperçu du premier lancement). */
  title?: string;
  tag?: string;
  showDetail?: boolean;
}) {
  const art = useQuestArt(q.id);
  const irl = q.id.startsWith('irl-');
  const preview = !onDone;
  const body = (
    <>
      <View style={st.tag}>
        <Text style={st.tagText}>{tag ?? domains[q.domain].label}</Text>
      </View>
      <Text style={[st.title, done && { textDecorationLine: 'line-through' }]} numberOfLines={6}>{title ?? q.title}</Text>
      {showDetail ? <Text style={st.detail} numberOfLines={4}>{q.detail}</Text> : null}
      {tall && (art || irl) ? (
        <View style={[st.art, irl ? { alignItems: 'flex-end' } : q.id !== 'mood' && { minHeight: 132 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {irl || q.id === 'mood' ? null : <View style={st.halo} />}
          {irl ? <Poster title={q.title} category={category} size={64} radius={18} /> : q.id === 'mood' ? <MoodRow size={44} /> : <QuestArt id={art!} height={108} />}
        </View>
      ) : null}
    </>
  );
  return (
    <View style={[st.tile, { backgroundColor: domainPastel[q.domain], minHeight: tall ? 250 : 170 }, done && { opacity: 0.55 }]}>
      {preview ? (
        <View style={{ flex: 1 }}>{body}</View>
      ) : (
        <PressableScale
          scaleTo={0.98}
          haptic={false}
          accessibilityRole="button"
          accessibilityLabel={tr('Détail de {0}', q.title)}
          onPress={() => router.push({ pathname: '/quest/[id]', params: { id: q.id } })}
          style={{ flex: 1 }}
        >
          {body}
        </PressableScale>
      )}
      <View style={[st.foot, preview && { alignItems: 'flex-end' }]}>
        <View style={st.xpPill}>
          <Glyph name="bolt" size={13} color="#6A2FC2" />
          <Text style={st.xpText}>+{q.xp} XP</Text>
        </View>
        {preview ? (
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {art && !tall ? <QuestArt id={art} height={54} /> : null}
          </View>
        ) : (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: done }}
            accessibilityLabel={done ? tr('{0} : faite', q.title) : tr('Valider {0}', q.title)}
            disabled={done}
            onPress={() => {
              tap();
              success();
              onDone?.();
            }}
            hitSlop={6}
            style={[st.check, done && st.checkOn]}
          >
            <Glyph name="check" size={20} color={done ? colors.onBrand : colors.onPastel} strokeWidth={2.6} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  tile: { borderRadius: 30, padding: 16 },
  tag: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  tagText: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: colors.onPastel },
  title: { fontFamily: fonts.medium, fontSize: 19, lineHeight: 24, color: colors.onPastel, marginTop: 12, letterSpacing: -0.2 },
  detail: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.onPastelMuted, marginTop: 6 },
  art: { flex: 1, minHeight: 70, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  /** Cercle de lumière derrière le dessin : la carte a du relief au lieu d'un grand aplat. */
  halo: { position: 'absolute', width: 132, height: 132, borderRadius: 66, backgroundColor: 'rgba(255,255,255,0.28)' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  xpPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  xpText: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: '#6A2FC2' },
  check: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.dark },
});
