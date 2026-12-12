import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { BG_COLORS, avatarShapes, randomAvatar, sanitize, type AvatarConfig, type Shape } from '@/lib/avatar';
import { useApp } from '@/store/app';

const lineProps = (s: Shape) => ({
  fill: s.fill ?? 'none',
  stroke: s.stroke,
  strokeWidth: s.stroke ? s.sw : undefined,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  opacity: s.op,
  fillRule: s.fr,
});

/** Avatar rond : fond coloré, personnage en aplats de couleur, sans contour. */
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
        {shapes.map((s, i) => {
          const p = lineProps(s);
          switch (s.t) {
            case 'path':
              return <Path key={i} d={s.d} {...p} />;
            case 'circle':
              return <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} {...p} />;
            case 'ellipse':
              return <Ellipse key={i} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} {...p} />;
            default:
              return <Rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} {...p} />;
          }
        })}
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
