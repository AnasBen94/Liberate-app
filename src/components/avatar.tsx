import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BG_COLORS, avatarShapes, randomAvatar, sanitize, type AvatarConfig } from '@/lib/avatar';
import { useApp } from '@/store/app';

/** Avatar rond : fond coloré, personnage en aplats de couleur (pièces du pack d'avatars). */
export function AvatarView({ config, size, ring, style }: { config: AvatarConfig; size: number; ring?: { color: string; width: number }; style?: StyleProp<ViewStyle> }) {
  const shapes = useMemo(() => avatarShapes(config), [config]);
  return (
    <View
      accessible={false}
      style={[
        { width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: BG_COLORS[config.bg] ?? BG_COLORS[0] },
        ring ? { borderWidth: ring.width, borderColor: ring.color } : null,
        style,
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 200 200">
        {shapes.map((s, i) => (
          <Path key={i} d={s.d} fill={s.fill} fillRule={s.fr} transform={s.tx || s.ty ? `translate(${s.tx ?? 0} ${s.ty ?? 0})` : undefined} />
        ))}
      </Svg>
    </View>
  );
}

/** Avatar de la personne : celui qu'elle a créé, sinon un avatar tiré de son prénom. */
export function useMyAvatar(): { config: AvatarConfig; custom: boolean } {
  const avatar = useApp((s) => s.profile.avatar);
  const prenom = useApp((s) => s.profile.prenom);
  const level = useApp((s) => s.level);
  const config = useMemo(() => (avatar ? sanitize(avatar, level) : randomAvatar(prenom || 'liberate', 1)), [avatar, prenom, level]);
  return { config, custom: !!avatar };
}

/** Avatar d'un ami, toujours le même pour un même prénom. */
export const friendAvatar = (name: string) => randomAvatar(`ami-${name}`, 10);
