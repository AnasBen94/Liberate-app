import { StyleSheet, View } from 'react-native';

import { Glyph } from '@/components/brand';
import { Txt } from '@/components/ui';
import { currentWeek } from '@/lib/streaks';
import { colors, fonts, isDark } from '@/theme';

// En sombre, plus la case est claire et vive, plus la journée a été remplie.
const DOT = isDark ? ['#40356B', '#6A4DB8', '#9A66F0', '#C39BFF'] : ['#E8E3F5', '#D3C4FA', '#BBA3FB', '#9470F5'];

/** La semaine du lundi au dimanche : une flamme pour chaque jour actif. */
export function WeekFlames({ active }: { active: (day: string) => boolean }) {
  const week = currentWeek();
  return (
    <View style={st.week}>
      {week.map((d) => {
        const on = active(d.day);
        return (
          <View key={d.day} style={st.col}>
            <Txt v="caption" style={[{ color: colors.ink }, d.isToday && { fontFamily: fonts.semibold }]}>{d.label}</Txt>
            <View style={[st.circle, on ? st.on : st.off, d.isToday && !on && { borderColor: colors.accent }]}>
              {on ? <Glyph name="flame" size={18} color={colors.onBrand} /> : <Txt v="label" style={{ color: d.isFuture ? colors.muted : colors.ink }}>{d.date}</Txt>}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Grille de points façon « contributions » : une case par jour, de gauche à droite. */
export function DotGrid({ values, cols, size = 12, gap = 5 }: { values: number[]; cols: number; size?: number; gap?: number }) {
  const rows: number[][] = [];
  for (let i = 0; i < values.length; i += cols) rows.push(values.slice(i, i + cols));
  return (
    <View style={{ gap }}>
      {rows.map((r, k) => (
        <View key={k} style={{ flexDirection: 'row', gap }}>
          {r.map((v, j) => (
            <View key={j} style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: DOT[Math.max(0, Math.min(3, v))] }} />
          ))}
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  col: { alignItems: 'center', gap: 8 },
  circle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: colors.brand },
  off: { borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface },
});
