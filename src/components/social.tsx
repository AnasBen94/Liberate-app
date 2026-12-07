import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';

import { Glyph } from '@/components/brand';
import { Glass } from '@/components/glass';

import { Txt } from '@/components/ui';
import { colors, fonts } from '@/theme';
import { bouncy } from '@/theme/motion';

const avatarColors = ['#FF5A3C', '#3D7BFF', '#E83F8A', '#1F9D57', '#D99A00'];

export function Avatars({ names, size = 26, ring = colors.white }: { names: string[]; size?: number; ring?: string }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {names.slice(0, 4).map((n, k) => (
        <View key={n} style={{ width: size, height: size, borderRadius: size / 2, marginLeft: k ? -8 : 0, backgroundColor: avatarColors[n.charCodeAt(0) % avatarColors.length], alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: ring }}>
          <Txt v="caption" style={{ color: colors.white, fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14 }}>{n.charAt(0)}</Txt>
        </View>
      ))}
    </View>
  );
}

export function HeartButton({ on, onPress, size = 44 }: { on: boolean; onPress: () => void; size?: number }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={on ? 'Retirer des intérêts' : 'Je suis intéressé'}
      onPress={() => {
        // Le cœur « éclate » quand on l'active.
        s.value = withSequence(withSpring(on ? 0.85 : 1.3, bouncy), withSpring(1, bouncy));
        onPress();
      }}
    >
      <Animated.View style={a}>
        <Glass radius={size / 2} tone={on ? 'dark' : 'light'} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Glyph name="heart" size={size * 0.45} color={on ? '#FF5A7A' : colors.dark} filled={on} />
        </Glass>
      </Animated.View>
    </Pressable>
  );
}
