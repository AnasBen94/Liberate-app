import { Pressable, View } from 'react-native';

import { Txt } from '@/components/ui';
import { colors, fonts } from '@/theme';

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
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={on ? 'Retirer des intérêts' : 'Je suis intéressé'} onPress={onPress} style={[{ backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', width: size, height: size, borderRadius: size / 2 }, on && { backgroundColor: colors.dark }]}>
      <Txt v="h3" style={{ color: on ? colors.white : colors.dark, lineHeight: 22 }}>{on ? '♥' : '♡'}</Txt>
    </Pressable>
  );
}
