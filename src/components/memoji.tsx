import { memo, useId, useMemo } from 'react';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { MEMOJI_VIEWBOX, memojiArt, type Memoji, type Shape } from '@/lib/memoji';

function ShapeEl({ s }: { s: Shape }) {
  const common = {
    fill: s.fill,
    opacity: s.op,
    fillOpacity: s.fop,
    transform: s.tf,
    stroke: s.stroke,
    strokeWidth: s.sw,
    strokeLinecap: s.stroke ? ('round' as const) : undefined,
    strokeLinejoin: s.stroke ? ('round' as const) : undefined,
  };
  if (s.k === 'circle') return <Circle cx={s.cx} cy={s.cy} r={s.r} {...common} />;
  if (s.k === 'ellipse') return <Ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} {...common} />;
  return <Path d={s.d} {...common} />;
}

/** Avatar dessiné (fond transparent : la couleur de profil passe derrière). */
export const MemojiView = memo(function MemojiView({ memoji, size }: { memoji: Memoji; size: number }) {
  const uid = 'mj' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const art = useMemo(() => memojiArt(memoji, uid), [memoji, uid]);
  return (
    <Svg width={size} height={size} viewBox={MEMOJI_VIEWBOX}>
      <Defs>
        {art.defs.map((g) =>
          g.type === 'radial' ? (
            <RadialGradient key={g.id} id={g.id} cx={g.cx} cy={g.cy} r={g.r} fx={g.fx ?? g.cx} fy={g.fy ?? g.cy}>
              {g.stops.map(([o, c, a]) => <Stop key={o} offset={o} stopColor={c} stopOpacity={a ?? 1} />)}
            </RadialGradient>
          ) : (
            <LinearGradient key={g.id} id={g.id} x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}>
              {g.stops.map(([o, c, a]) => <Stop key={o} offset={o} stopColor={c} stopOpacity={a ?? 1} />)}
            </LinearGradient>
          ),
        )}
      </Defs>
      {art.shapes.map((s, i) => <ShapeEl key={i} s={s} />)}
    </Svg>
  );
});
