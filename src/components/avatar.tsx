import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { BG_COLORS, FRAMES, avatarMarkup, isLegacyAvatar, randomAvatar, sanitize, type AvatarConfig } from '@/lib/avatar';
import { useApp } from '@/store/app';

/** Avatar rond : fond pastel, personnage Notionists (traits noirs, aplats blancs). */
export function AvatarView({
  config,
  size,
  ring,
  style,
  frame = 'bust',
}: {
  config: AvatarConfig;
  size: number;
  ring?: { color: string; width: number };
  style?: StyleProp<ViewStyle>;
  /** « face » : cadré sur le visage (vignettes de l'éditeur pour les yeux, la bouche…). */
  frame?: keyof typeof FRAMES;
}) {
  const xml = useMemo(
    () => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${FRAMES[frame]}">${avatarMarkup(config)}</svg>`,
    [config, frame],
  );
  return (
    <View
      accessible={false}
      style={[
        { width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: BG_COLORS[config.bg] ?? BG_COLORS[0] },
        ring ? { borderWidth: ring.width, borderColor: ring.color } : null,
        style,
      ]}
    >
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
}

/** Avatar de la personne : celui qu'elle a créé, sinon un avatar tiré de son prénom. */
export function useMyAvatar(): { config: AvatarConfig; custom: boolean } {
  const avatar = useApp((s) => s.profile.avatar);
  const prenom = useApp((s) => s.profile.prenom);
  const level = useApp((s) => s.level);
  const custom = !!avatar && !isLegacyAvatar(avatar);
  const config = useMemo(() => (custom ? sanitize(avatar, level) : randomAvatar(prenom || 'liberate', 1)), [avatar, custom, prenom, level]);
  return { config, custom };
}

/** Avatar d'un ami, toujours le même pour un même prénom. */
export const friendAvatar = (name: string) => randomAvatar(`ami-${name}`, 10);
