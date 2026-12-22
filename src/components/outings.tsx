import { router } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { Glyph, type GlyphName } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { Meta, Xp } from '@/components/sand';
import { Avatars } from '@/components/social';
import { Txt } from '@/components/ui';
import { CATEGORIES, IRL_XP, dayLabel, friendsLabel, posterLabel, priceLabel, whenLabel, type EventCategory, type IrlEvent } from '@/lib/irl';
import { colors, fonts } from '@/theme';

/** Couleurs et pictogramme de l'affiche de chaque catégorie de sortie. */
export const CATEGORY_LOOK: Record<EventCategory, { bg: string; fg: string; accent: string; icon: GlyphName }> = {
  sport: { bg: '#8E3FE0', fg: '#FFFFFF', accent: '#EAD6FF', icon: 'steps' },
  culture: { bg: '#6A3FCB', fg: '#FFFFFF', accent: '#D9D2FF', icon: 'ticket' },
  food: { bg: '#F9D3F2', fg: '#5A1650', accent: '#A3348F', icon: 'food' },
  soiree: { bg: '#4A2391', fg: '#F3DDFF', accent: '#C99BFF', icon: 'music' },
  nature: { bg: '#C79BF2', fg: '#2D1258', accent: '#4F2391', icon: 'leaf' },
  atelier: { bg: '#B83C94', fg: '#FFE9F8', accent: '#FFC9EC', icon: 'palette' },
};

/** Affiche carrée d'une sortie : un fond franc, un pictogramme et deux mots en capitales. */
export function Poster({ title, tag, category, size = 80, radius }: { title: string; tag?: string; category: EventCategory; size?: number; radius?: number }) {
  const look = CATEGORY_LOOK[category];
  const label = posterLabel({ title, tag });
  const pad = size * 0.11;
  const inner = size - pad * 2;
  const longest = Math.max(...label.split(' ').map((w) => w.length));
  const oneLine = label.length <= 6;
  const fontSize = oneLine ? Math.min(size * 0.3, inner / (label.length * 0.74)) : Math.min(size * 0.19, inner / (longest * 0.72));
  return (
    <View
      style={[st.poster, { width: size, height: size, borderRadius: radius ?? size * 0.25, padding: pad, backgroundColor: look.bg }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Glyph name={look.icon} size={size * 0.22} color={look.accent} />
      <Text numberOfLines={oneLine ? 1 : 3} style={{ fontFamily: fonts.bold, color: look.fg, fontSize, lineHeight: fontSize * 1.02, letterSpacing: -0.3 }}>
        {label}
      </Text>
    </View>
  );
}

/** Carte d'une sortie dans une liste : affiche, titre, quand · XP · prix, et les amis intéressés. */
export function EventRow({ e, withDay = true }: { e: IrlEvent; withDay?: boolean }) {
  return (
    <PressableScale
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={`${e.title}, ${dayLabel(e.day)} à ${whenLabel(e.start)}`}
      onPress={() => router.push({ pathname: '/event/[id]', params: { id: e.id } })}
      style={st.row}
    >
      <Poster title={e.title} tag={e.tag} category={e.category} size={80} />
      <View style={{ flex: 1 }}>
        <Txt v="h3" style={{ fontFamily: fonts.medium }} numberOfLines={1}>{e.title}</Txt>
        <Meta
          style={{ marginTop: 2 }}
          items={[withDay ? `${dayLabel(e.day)} ${whenLabel(e.start)}` : whenLabel(e.start), <Xp key="xp" xp={IRL_XP} />, priceLabel(e)]}
        />
        {e.friendsInterested.length ? (
          <View style={st.friends}>
            <Avatars names={e.friendsInterested} size={22} />
            <Txt v="small" numberOfLines={1} style={{ flex: 1 }}>{friendsLabel(e.friendsInterested)}</Txt>
          </View>
        ) : (
          <Txt v="small" numberOfLines={1} style={{ marginTop: 4 }}>{e.venue} · {e.area}</Txt>
        )}
      </View>
    </PressableScale>
  );
}

export const categoryLabel = (c: EventCategory) => CATEGORIES[c].label;

/** Ouvre l'itinéraire vers un lieu dans l'appli de cartes du téléphone. */
export function openDirections(place: string) {
  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`).catch(() => {});
}

const st = StyleSheet.create({
  poster: { justifyContent: 'space-between', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderRadius: 28, padding: 12 },
  friends: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
});
