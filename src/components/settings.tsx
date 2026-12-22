import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { Glyph, type GlyphName } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { Txt } from '@/components/ui';
import { tap } from '@/lib/device';
import { colors, fonts, space } from '@/theme';
import { spring } from '@/theme/motion';

/** Blocs de réglages partagés (Réglages, Connexions) : section en verre, lignes, interrupteur. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: space.xl }}>
      <Txt v="caption" style={st.sectionTitle}>{title.toUpperCase()}</Txt>
      <View style={[st.card, glassHost]}>
        <GlassBg radius={24} />
        {children}
      </View>
    </View>
  );
}

export function Row({ icon, label, sub, right, onPress, last }: { icon: GlyphName; label: string; sub?: string; right?: ReactNode; onPress?: () => void; last?: boolean }) {
  const body = (
    <>
      <View style={st.icon}><Glyph name={icon} size={18} color={colors.accent} /></View>
      <View style={{ flex: 1 }}>
        <Txt v="label" style={{ fontFamily: fonts.semibold }}>{label}</Txt>
        {sub ? <Txt v="small">{sub}</Txt> : null}
      </View>
      {right ?? (onPress ? <Glyph name="next" size={20} color={colors.muted} /> : null)}
    </>
  );
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={[st.row, last && { borderBottomWidth: 0 }]}>
        {body}
      </Pressable>
    );
  }
  return <View style={[st.row, last && { borderBottomWidth: 0 }]}>{body}</View>;
}

export function Switch({ on, onPress, label, busy }: { on: boolean; onPress: () => void; label: string; busy?: boolean }) {
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(on ? 20 : 0, spring) }] }));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, busy }}
      disabled={busy}
      onPress={() => {
        tap();
        onPress();
      }}
      style={[st.switch, on && { backgroundColor: colors.brand }, busy && { opacity: 0.5 }]}
    >
      <Animated.View style={[st.knob, knob]} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  sectionTitle: { fontFamily: fonts.semibold, letterSpacing: 1, marginLeft: 6, marginBottom: 8 },
  card: { backgroundColor: colors.surface, borderRadius: 24, paddingHorizontal: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, minHeight: 56 },
  icon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  switch: { width: 50, height: 30, borderRadius: 15, backgroundColor: colors.handle, padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white },
});
