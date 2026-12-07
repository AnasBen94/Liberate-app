import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BadgeGlyph } from '@/components/brand';
import { Card, Txt } from '@/components/ui';
import { BADGES, STAGES, localDay, type BadgeId } from '@/lib/progression';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';

const lastDays = (n: number) => {
  const out: { key: string; label: string }[] = [];
  for (let k = n - 1; k >= 0; k--) {
    const d = new Date();
    d.setDate(d.getDate() - k);
    out.push({ key: localDay(d), label: d.toLocaleDateString('fr-FR', { weekday: 'narrow' }).toUpperCase() });
  }
  return out;
};

export default function Progres() {
  const level = useApp((s) => s.level);
  const streak = useApp((s) => s.streak);
  const history = useApp((s) => s.history);
  const badges = useApp((s) => s.badges);
  const days = lastDays(7);
  const max = Math.max(50, ...days.map((d) => history[d.key] ?? 0));
  const week = days.reduce((a, d) => a + (history[d.key] ?? 0), 0);

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView contentContainerStyle={st.body}>
        <Txt v="title" style={{ marginTop: space.md }}>Progrès</Txt>

        <View style={st.figures}>
          {[
            ['Niveau', String(level)],
            ['Série', `${streak} j`],
            ['XP · 7 jours', String(week)],
          ].map(([l, v]) => (
            <Card key={l} style={{ flex: 1 }}>
              <Txt v="caption">{l}</Txt>
              <Txt v="h2" style={{ marginTop: 2 }}>{v}</Txt>
            </Card>
          ))}
        </View>

        <Txt v="h2" style={st.h}>Ta semaine</Txt>
        <Card>
          <View style={st.bars}>
            {days.map((d) => {
              const v = history[d.key] ?? 0;
              return (
                <View key={d.key} style={st.barCol}>
                  <View style={st.barTrack}>
                    <View style={{ height: `${(v / max) * 100}%`, backgroundColor: v ? colors.brand : 'transparent', borderRadius: 6 }} />
                  </View>
                  <Txt v="caption" style={{ textAlign: 'center', marginTop: 6 }}>{d.label}</Txt>
                </View>
              );
            })}
          </View>
          <Txt v="small" style={{ marginTop: space.md }}>XP gagnés par jour grâce à tes quêtes.</Txt>
        </Card>

        <Txt v="h2" style={st.h}>Ta métamorphose</Txt>
        <Card>
          {STAGES.map((s, k) => {
            const reached = k + 1 <= level;
            return (
              <View key={s} style={st.stage}>
                <View style={[st.stageDot, reached && { backgroundColor: colors.brand, borderColor: colors.brand }]} />
                <Txt v="label" style={{ flex: 1, color: reached ? colors.ink : colors.muted, fontFamily: k + 1 === level ? fonts.semibold : fonts.medium }}>{s}</Txt>
                <Txt v="caption">niv. {k + 1}</Txt>
              </View>
            );
          })}
        </Card>

        <Txt v="h2" style={st.h}>Badges</Txt>
        <View style={st.badges}>
          {(Object.keys(BADGES) as BadgeId[]).map((b) => {
            const own = badges.includes(b);
            return (
              <View key={b} style={[st.badge, { opacity: own ? 1 : 0.35 }]}>
                <View style={[st.badgeIcon, { backgroundColor: own ? BADGES[b].color : '#C9C9D3' }]}><BadgeGlyph id={b} size={22} /></View>
                <Txt v="caption" style={{ textAlign: 'center', marginTop: 6 }}>{BADGES[b].label.replace(/^Le (badge )?/, '')}</Txt>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.lg, paddingBottom: space.xxl },
  figures: { flexDirection: 'row', gap: 10, marginTop: space.lg },
  h: { marginTop: space.xxl, marginBottom: space.sm },
  bars: { flexDirection: 'row', gap: 8, height: 130 },
  barCol: { flex: 1 },
  barTrack: { flex: 1, justifyContent: 'flex-end' },
  stage: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7 },
  stageDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#C9C9D3' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  badge: { width: 76, alignItems: 'center' },
  badgeIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
