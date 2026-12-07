import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { Glyph } from '@/components/brand';
import { Txt } from '@/components/ui';
import type { Quest } from '@/lib/types';
import { colors, domains, fonts } from '@/theme';

export function QuestRow({ q, done, highlight, onPress }: { q: Quest; done: boolean; highlight?: boolean; onPress: () => void }) {
  const color = domains[q.domain].color;
  const pulse = useRef(new Animated.Value(0)).current;

  // Le jour 1, la première quête respire doucement pour guider la première action.
  useEffect(() => {
    if (!highlight) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [highlight, pulse]);

  const bg = pulse.interpolate({ inputRange: [0, 1], outputRange: ['rgba(124,57,214,0)', 'rgba(124,57,214,0.08)'] });

  return (
    <Animated.View style={[st.wrap, highlight && { backgroundColor: bg }]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`${q.title}, ${q.xp} XP`}
        onPress={onPress}
        disabled={done}
        style={st.row}
      >
        <View style={[st.check, { borderColor: color }, done && { backgroundColor: color }]}>
          {done ? <Glyph name="check" size={16} color={colors.white} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Txt v="label" style={[{ fontFamily: fonts.semibold }, done && { color: colors.muted, textDecorationLine: 'line-through' }]}>{q.title}</Txt>
          <Txt v="small">{q.detail}</Txt>
        </View>
        <Txt v="label" style={{ color, fontFamily: fonts.semibold }}>+{q.xp} XP</Txt>
      </Pressable>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  wrap: { borderRadius: 16, marginHorizontal: -8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 8, minHeight: 64 },
  check: { width: 30, height: 30, borderRadius: 15, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
});
