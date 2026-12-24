import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { CATEGORY_LOOK, Poster } from '@/components/outings';
import { Chip, PlaceHeader } from '@/components/sand';
import { TAB_BAR_SPACE } from '@/components/tabbar';
import { Txt } from '@/components/ui';
import { tap } from '@/lib/device';
import { CATEGORIES, getEvents, venuesFrom, type EventCategory, type IrlEvent, type Venue } from '@/lib/irl';
import { localDay } from '@/lib/progression';
import { colors, fonts, isDark, space } from '@/theme';

const HEADER = 150; // place laissée à l'en-tête et aux filtres, sous la zone de sécurité
const BOTTOM = 200; // place laissée au bouton « Afficher la liste » et à la barre d'onglets
const PIN_W = 124;

/**
 * Carte des sorties : un repère par lieu, avec les affiches empilées de ses événements.
 * Le fond est un plan illustré, centré sur toi ; la vraie carte arrivera avec les vrais agendas.
 */
export default function Carte() {
  const insets = useSafeAreaInsets();
  const [events, setEvents] = useState<IrlEvent[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [week, setWeek] = useState(true);
  const [cat, setCat] = useState<EventCategory | null>(null);

  useEffect(() => {
    getEvents().then(setEvents);
  }, []);

  const today = localDay();
  const all = venuesFrom(events, today);
  const shown = venuesFrom(
    events.filter((e) => (week ? e.day >= today : e.day === today) && (!cat || e.category === cat)),
    today,
  );
  // Même échelle quels que soient les filtres : les repères ne bougent pas quand on filtre.
  const maxX = Math.max(0.5, ...all.map((v) => Math.abs(v.pos.x)));
  const maxY = Math.max(0.5, ...all.map((v) => Math.abs(v.pos.y)));
  const top = insets.top + HEADER;
  const area = { top, h: Math.max(0, size.h - top - BOTTOM) };
  const cx = size.w / 2;
  const cy = area.top + area.h / 2;
  const sx = Math.max(0, cx - PIN_W / 2 - 6) / maxX;
  const sy = Math.max(0, area.h / 2 - 60) / maxY;
  const at = (v: Venue) => ({ x: cx + v.pos.x * sx, y: cy - v.pos.y * sy });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((s) => (s.w === width && s.h === height ? s : { w: width, h: height }));
  };

  return (
    <View style={st.root} onLayout={onLayout}>
      {size.w > 0 ? <MapBackground w={size.w} h={size.h} /> : null}

      {size.w > 0
        ? shown.map((v) => {
            const p = at(v);
            const first = v.events[0];
            const second = v.events[1];
            const more = v.events.length - 1;
            return (
              <Pressable
                key={v.id}
                accessibilityRole="button"
                accessibilityLabel={`${v.name} : ${v.events.length} sortie${v.events.length > 1 ? 's' : ''}`}
                onPress={() => {
                  tap();
                  router.push({ pathname: '/lieu/[id]', params: { id: v.id } });
                }}
                style={[st.pin, { left: p.x - PIN_W / 2, top: p.y - 32 }]}
              >
                <View style={st.stack}>
                  {second ? <View style={[st.back, { backgroundColor: CATEGORY_LOOK[second.category].bg }]} /> : null}
                  <View style={st.front}>
                    <Poster title={first.title} tag={first.tag} category={first.category} size={58} radius={14} />
                  </View>
                </View>
                <Text style={st.pinName} numberOfLines={1}>{first.title}</Text>
                {more > 0 ? <Text style={st.pinMore}>+{more} autre{more > 1 ? 's' : ''}</Text> : null}
              </Pressable>
            );
          })
        : null}

      {size.w > 0 ? <View style={[st.me, { left: cx - 11, top: cy - 11 }]} accessibilityLabel="Ta position" /> : null}

      <SafeAreaView edges={['top']} style={st.overlay} pointerEvents="box-none">
        <View style={{ paddingHorizontal: space.xl, paddingTop: space.md }}>
          <PlaceHeader />
        </View>
        <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
          <Chip label={week ? 'Cette semaine' : "Aujourd'hui"} icon="calendar" on={false} onPress={() => setWeek((w) => !w)} />
          {(Object.keys(CATEGORIES) as EventCategory[]).map((c) => (
            <Chip key={c} label={CATEGORIES[c].label} icon={CATEGORY_LOOK[c].icon} iconColor={CATEGORIES[c].color} on={cat === c} onPress={() => setCat(cat === c ? null : c)} />
          ))}
        </ScrollView>
        <Txt v="caption" style={st.note}>Plan illustratif · lieux d’exemple</Txt>
      </SafeAreaView>

      {size.w > 0 && !shown.length ? (
        <View style={[st.empty, { top: cy - 50 }]}>
          <Txt v="h3">Rien avec ces filtres</Txt>
          <Txt v="small">Essaie « Cette semaine » ou une autre catégorie.</Txt>
        </View>
      ) : null}

      <View style={st.bottom} pointerEvents="box-none">
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/(tabs)/sorties')} style={st.listBtn}>
          <Glyph name="list" size={20} color={colors.onBrand} />
          <Text style={st.listText}>Afficher la liste</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Plan illustré : rues, deux parcs et une rivière, dessinés à la taille de l'écran. */
// Couleurs du plan dessiné : sable le jour, indigo la nuit.
const MAP = isDark ? { land: '#241B46', park: '#3B2A66', water: '#332A6E', road: '#3A2F63', edge: '#2F2556', note: 'rgba(29,21,58,0.85)', more: '#CFC8E6' } : { land: '#EFEBFB', park: '#DCCBF5', water: '#C9BFF5', road: '#FFFFFF', edge: '#DDD5F2', note: 'rgba(255,255,255,0.85)', more: '#5F5A52' };

function MapBackground({ w, h }: { w: number; h: number }) {
  const v = [0.1, 0.3, 0.52, 0.74].map((k) => w * k);
  const hz = [0.2, 0.36, 0.53, 0.69, 0.85].map((k) => h * k);
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Rect width={w} height={h} fill={MAP.land} />
      <Rect x={w * 0.04} y={h * 0.58} width={w * 0.3} height={h * 0.16} rx={18} fill={MAP.park} />
      <Rect x={w * 0.6} y={h * 0.12} width={w * 0.2} height={h * 0.09} rx={14} fill={MAP.park} />
      <Path d={`M${w} ${h * 0.05} C${w * 0.9} ${h * 0.3} ${w * 0.86} ${h * 0.5} ${w * 0.9} ${h * 0.66} C${w * 0.93} ${h * 0.8} ${w * 0.95} ${h * 0.92} ${w * 0.92} ${h} L${w} ${h} Z`} fill={MAP.water} />
      {v.map((x, i) => (
        <Path key={`v${i}`} d={`M${x} 0 L${x + w * 0.03} ${h}`} stroke={MAP.road} strokeWidth={3.5} />
      ))}
      {hz.map((y, i) => (
        <Path key={`h${i}`} d={`M0 ${y} L${w} ${y - h * 0.02}`} stroke={MAP.road} strokeWidth={3.5} />
      ))}
      <Path d={`M${w * 0.46} 0 L${w * 0.5} ${h}`} stroke={MAP.edge} strokeWidth={12} />
      <Path d={`M${w * 0.46} 0 L${w * 0.5} ${h}`} stroke={MAP.road} strokeWidth={8} />
      <Path d={`M0 ${h * 0.47} L${w * 0.88} ${h * 0.42}`} stroke={MAP.edge} strokeWidth={11} />
      <Path d={`M0 ${h * 0.47} L${w * 0.88} ${h * 0.42}`} stroke={MAP.road} strokeWidth={7} />
    </Svg>
  );
}

const halo = { textShadowColor: MAP.land, textShadowRadius: 4, textShadowOffset: { width: 0, height: 0 } };

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: MAP.land },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  chips: { gap: 8, paddingHorizontal: space.xl, paddingTop: space.md },
  pin: { position: 'absolute', width: PIN_W, alignItems: 'center' },
  stack: { width: 64, height: 64 },
  back: { position: 'absolute', top: 0, left: 0, width: 64, height: 64, borderRadius: 17, borderWidth: 3, borderColor: colors.white, transform: [{ rotate: '9deg' }, { translateX: 5 }, { translateY: -2 }] },
  front: { borderRadius: 17, borderWidth: 3, borderColor: colors.white, overflow: 'hidden', shadowColor: '#21174A', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  pinName: { marginTop: 6, fontFamily: fonts.semibold, fontSize: 13.5, lineHeight: 17, color: colors.ink, textAlign: 'center', ...halo },
  pinMore: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 15, color: MAP.more, ...halo },
  me: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: colors.dark, borderWidth: 4, borderColor: colors.white },
  empty: { position: 'absolute', left: space.xl, right: space.xl, backgroundColor: colors.surface, borderRadius: 24, padding: space.lg, alignItems: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: TAB_BAR_SPACE - 8, alignItems: 'center', gap: 8 },
  note: { alignSelf: 'flex-start', marginLeft: space.xl, marginTop: 8, backgroundColor: MAP.note, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2, overflow: 'hidden' },
  listBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.dark, borderRadius: 999, paddingHorizontal: 22, minHeight: 52 },
  listText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.onBrand },
});
