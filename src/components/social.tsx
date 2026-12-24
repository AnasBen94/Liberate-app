import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';

import { ProfilePic } from '@/components/profilePic';
import { Glyph } from '@/components/brand';
import { Glass } from '@/components/glass';
import { FRIEND_FACE } from '@/lib/irl';

import { colors } from '@/theme';
import { bouncy } from '@/theme/motion';
import { tr } from '@/i18n/tr';

/** Pile de photos d'amis (initiale sur une couleur, toujours la même pour un même prénom). */
export function Avatars({ names, size = 26, ring = colors.white }: { names: string[]; size?: number; ring?: string }) {
  return (
    <View style={{ flexDirection: 'row' }} accessibilityLabel={names.join(', ')}>
      {names.slice(0, 4).map((n, k) => (
        <ProfilePic key={n} name={n} mode="avatar" portrait={FRIEND_FACE[n]} size={size} ring={ring} style={{ marginLeft: k ? -8 : 0 }} />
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
      accessibilityLabel={on ? tr('Retirer des intérêts') : tr('Je suis intéressé')}
      onPress={() => {
        // Le cœur « éclate » quand on l'active.
        s.set(withSequence(withSpring(on ? 0.85 : 1.3, bouncy), withSpring(1, bouncy)));
        onPress();
      }}
    >
      <Animated.View style={a}>
        <Glass radius={size / 2} tone={on ? 'dark' : 'light'} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Glyph name="heart" size={size * 0.45} color={on ? colors.accent : colors.ink} filled={on} />
        </Glass>
      </Animated.View>
    </Pressable>
  );
}
