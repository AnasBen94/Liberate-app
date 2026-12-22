import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { MyPic } from '@/components/profilePic';
import { Glyph, type GlyphName } from '@/components/brand';
import { Txt } from '@/components/ui';
import { tap } from '@/lib/device';
import { colors, fonts, isDark } from '@/theme';
import { tr } from '@/i18n/tr';

/* Briques du style « sable » : puces blanches, ligne d'infos, XP, boutons ronds, en-tête « À proximité ». */

/** Puce blanche, avec pictogramme coloré et compteur. Sélectionnée : noire. */
export function Chip({
  label,
  count,
  icon,
  iconColor = colors.ink,
  art,
  on = false,
  onPress,
  bordered = false,
}: {
  label?: string;
  count?: number;
  icon?: GlyphName;
  iconColor?: string;
  /** Petit dessin à la place du pictogramme. */
  art?: ReactNode;
  on?: boolean;
  onPress?: () => void;
  bordered?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={label}
      onPress={() => {
        tap();
        onPress?.();
      }}
      style={[st.chip, bordered && !on && st.chipBorder, on && st.chipOn, !label && st.chipIcon]}
    >
      {art}
      {icon ? <Glyph name={icon} size={19} color={on ? colors.onBrand : iconColor === colors.brand ? colors.accent : iconColor} /> : null}
      {label ? (
        <Text style={[st.chipText, on && { color: colors.onBrand }]}>
          {label}
          {count !== undefined ? <Text style={{ color: on ? colors.onBrand : colors.muted }}> ({count})</Text> : null}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Petit point qui sépare les infos d'une ligne. */
export function Dot() {
  return <View style={st.dot} />;
}

/** Ligne d'infos grises (heure · XP · distance), séparées par des points. */
export function Meta({ items, style }: { items: (ReactNode | null | false | undefined)[]; style?: StyleProp<ViewStyle> }) {
  const shown = items.filter(Boolean);
  return (
    <View style={[st.meta, style]}>
      {shown.map((it, k) => (
        <View key={k} style={st.metaItem}>
          {k > 0 ? <Dot /> : null}
          {typeof it === 'string' ? <Txt v="small" numberOfLines={1}>{it}</Txt> : it}
        </View>
      ))}
    </View>
  );
}

/** « +60 XP » en violet, avec l'éclair. */
export function Xp({ xp, size = 14 }: { xp: number; size?: number }) {
  return (
    <View style={st.xp}>
      <Glyph name="bolt" size={size} color={colors.accent} />
      <Text style={[st.xpText, { fontSize: size }]}>+{xp} XP</Text>
    </View>
  );
}

/** Bouton rond (blanc par défaut). */
export function RoundButton({ icon, label, onPress, dark = false, size = 48 }: { icon: GlyphName; label: string; onPress: () => void; dark?: boolean; size?: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        tap();
        onPress();
      }}
      style={[st.round, { width: size, height: size, borderRadius: size / 2 }, dark && { backgroundColor: colors.dark }]}
    >
      <Glyph name={icon} size={size * 0.44} color={dark ? colors.onBrand : colors.ink} />
    </Pressable>
  );
}

/** Vignette « mini plan » avec un repère, à gauche des en-têtes de lieu. */
export function MapTile({ size = 52, bg = colors.surface }: { size?: number; bg?: string }) {
  return (
    <View style={[st.mapTile, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: bg }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 52 52">
        <Path d="M-4 18L56 30M18 -4L26 56M38 -4L32 56" stroke={isDark || bg === colors.surface ? colors.line : '#FFFFFF'} strokeWidth={5} fill="none" />
        <Path d="M26 40s-8.5-7.4-8.5-13.8a8.5 8.5 0 0 1 17 0C34.5 32.6 26 40 26 40z" fill={colors.accent} />
        <Path d="M26 29.2a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" fill={bg} />
      </Svg>
    </View>
  );
}

/** En-tête des onglets Sorties et Carte : « À proximité », puis la photo de profil qui ouvre le profil. */
export function PlaceHeader({ title = tr('À proximité'), subtitle = tr('Autour de toi') }: { title?: string; subtitle?: string }) {
  return (
    <View style={st.header}>
      <MapTile />
      <View style={{ flex: 1 }}>
        <Txt v="h3" style={{ fontSize: 20, lineHeight: 26 }} accessibilityRole="header">{title}</Txt>
        <Txt v="small">{subtitle}</Txt>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('Profil')} onPress={() => router.navigate('/(tabs)/profil')}>
        <MyPic size={52} ring={colors.surface} />
      </Pressable>
    </View>
  );
}

/** Titre de section avec la flèche ronde « Tout voir » à droite. */
export function SectionHead({ title, onMore, moreLabel = tr('Tout voir') }: { title: string; onMore?: () => void; moreLabel?: string }) {
  return (
    <View style={st.section}>
      <Txt v="h2" style={{ flex: 1 }} accessibilityRole="header">{title}</Txt>
      {onMore ? <RoundButton icon="arrow" label={moreLabel} onPress={onMore} /> : null}
    </View>
  );
}

const st = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: colors.surface },
  chipBorder: { borderWidth: 1.5, borderColor: colors.line },
  chipOn: { backgroundColor: colors.dark },
  chipIcon: { width: 44, paddingHorizontal: 0, justifyContent: 'center' },
  chipText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.ink },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.muted, marginHorizontal: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', rowGap: 2 },
  metaItem: { flexDirection: 'row', alignItems: 'center' },
  xp: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  xpText: { fontFamily: fonts.semibold, color: colors.accent, lineHeight: 20 },
  round: { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  mapTile: { overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  section: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
