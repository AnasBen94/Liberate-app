import { Camera, Map, Marker, NativeUserLocation, type CameraRef, type ViewStateChangeEvent } from '@maplibre/maplibre-react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, type NativeSyntheticEvent } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glyph, type GlyphName } from '@/components/brand';
import { Chip, PlaceHeader } from '@/components/sand';
import { TAB_BAR_SPACE } from '@/components/tabbar';
import { Txt } from '@/components/ui';
import { tap } from '@/lib/device';
import { KIND_ORDER, PLACE_KINDS, distanceLabel, distanceM, pitchName, type Bbox, type Place, type PlaceKind, type PitchSport } from '@/lib/osm';
import { directionsUrl, fetchPlaces } from '@/lib/places';
import { colors, fonts, isDark, space } from '@/theme';
import { tr } from '@/i18n/tr';

/** Fond de carte OpenFreeMap (données OpenStreetMap) : gratuit, sans clé, couvre le monde entier. */
const MAP_STYLE = `https://tiles.openfreemap.org/styles/${isDark ? 'dark' : 'positron'}`;
/** En dessous de ce zoom, la zone est trop grande pour charger les lieux. */
const MIN_ZOOM = 12;
const MAX_PINS = 150;
/** Point de départ si la position n'est pas disponible (Paris). */
const FALLBACK: [number, number] = [2.3522, 48.8566];

const ICON: Record<PlaceKind, GlyphName> = {
  food: 'food',
  sport: 'ball',
  fitness: 'dumbbell',
  piscine: 'waves',
  parc: 'trees',
  culture: 'drama',
};

/** Icône du sport précis d'un terrain. */
const SPORT_ICON: Record<PitchSport, GlyphName> = { foot: 'goal', basket: 'ball', tennis: 'racket', volley: 'ball', hand: 'ball', multi: 'goal' };
/** « Terrain de foot », « Restaurant »… */
const kindName = (p: Place) => tr(p.kind === 'sport' ? pitchName(p.sport) : PLACE_KINDS[p.kind].unnamed);
/** Les détails viennent en français d'osm.ts (partagé avec le serveur) : traduits morceau par morceau. */
const detailText = (d?: string) => d?.split(' · ').map((x) => tr(x)).join(' · ');

type LngLat = [number, number];

/** Vraie carte : restos, terrains de foot et de basket, salles, piscines, parcs et lieux culturels autour de toi. */
export default function Carte() {
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraRef>(null);
  const [me, setMe] = useState<LngLat | null>(null);
  const [start, setStart] = useState<LngLat | null>(null);
  const [view, setView] = useState<{ center: LngLat; zoom: number } | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState<PlaceKind | null>(null);
  const [picked, setPicked] = useState<Place | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loaded = useRef(new Set<string>());

  // Position : demandée une fois, à l'ouverture de la carte. Sans accord, la carte démarre sur Paris.
  useEffect(() => {
    let alive = true;
    (async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync().catch(() => ({ granted: false }));
      if (!granted) {
        if (alive) setStart(FALLBACK);
        return;
      }
      const last = await Location.getLastKnownPositionAsync().catch(() => null);
      if (last && alive) {
        setMe([last.coords.longitude, last.coords.latitude]);
        setStart([last.coords.longitude, last.coords.latitude]);
      }
      const now = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null);
      if (!alive) return;
      if (now) {
        const p: LngLat = [now.coords.longitude, now.coords.latitude];
        setMe(p);
        setStart((s) => s ?? p);
        if (last) camera.current?.easeTo({ center: p, duration: 600 });
      } else {
        setStart((s) => s ?? FALLBACK);
      }
    })();
    return () => {
      alive = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const load = useCallback(async (bounds: Bbox) => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetchPlaces(bounds);
      const key = res.bbox.join(',');
      if (!loaded.current.has(key)) {
        if (res.places.length) loaded.current.add(key);
        // On garde les lieux déjà chargés autour pour que la carte ne clignote pas quand on la déplace.
        setPlaces((prev) => {
          const byId = new globalThis.Map(prev.map((p) => [p.id, p] as const));
          for (const p of res.places) byId.set(p.id, p);
          return [...byId.values()].slice(-1500);
        });
      }
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const onRegionDidChange = (e: NativeSyntheticEvent<ViewStateChangeEvent>) => {
    const { center, zoom, bounds } = e.nativeEvent;
    setView({ center: [center[0], center[1]], zoom });
    if (timer.current) clearTimeout(timer.current);
    if (zoom < MIN_ZOOM) return;
    timer.current = setTimeout(() => load(bounds), 500);
  };

  // Les lieux visibles, du plus proche au plus loin du centre de la carte, plafonnés pour rester fluides.
  const shown = useMemo(() => {
    if (!view || view.zoom < MIN_ZOOM) return [];
    const c = { lng: view.center[0], lat: view.center[1] };
    return places
      .filter((p) => !kind || p.kind === kind)
      .map((p) => ({ p, d: distanceM(c, p) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, MAX_PINS)
      .map((x) => x.p);
  }, [places, kind, view]);

  const recenter = () => {
    tap();
    if (me) camera.current?.flyTo({ center: me, zoom: 14.5, duration: 900 });
    else Location.requestForegroundPermissionsAsync().catch(() => undefined);
  };

  const zoomedOut = view != null && view.zoom < MIN_ZOOM;
  const top = insets.top + 132;

  return (
    <View style={st.root}>
      {start ? (
        <Map
          style={StyleSheet.absoluteFill}
          mapStyle={MAP_STYLE}
          compass={false}
          logo={false}
          attribution
          attributionPosition={{ top: top + 8, right: 8 }}
          onRegionDidChange={onRegionDidChange}
          onPress={() => setPicked(null)}
        >
          <Camera ref={camera} initialViewState={{ center: start, zoom: 14.5 }} />
          {me ? <NativeUserLocation /> : null}
          {shown.map((p) => {
            const on = picked?.id === p.id;
            const look = PLACE_KINDS[p.kind];
            const icon = p.kind === 'sport' && p.sport ? SPORT_ICON[p.sport] : ICON[p.kind];
            return (
              <Marker key={p.id} id={p.id} lngLat={[p.lng, p.lat]} anchor="center" onPress={() => { tap(); setPicked(p); }}>
                <View style={[st.pin, { backgroundColor: look.color }, on && st.pinOn]} accessibilityLabel={`${tr(p.name)}, ${kindName(p)}`}>
                  <Glyph name={icon} size={on ? 18 : 14} color={colors.white} strokeWidth={2.4} />
                </View>
              </Marker>
            );
          })}
        </Map>
      ) : (
        <View style={st.boot}>
          <ActivityIndicator color={colors.ink} />
        </View>
      )}

      <SafeAreaView edges={['top']} style={st.overlay} pointerEvents="box-none">
        <View style={{ paddingHorizontal: space.xl, paddingTop: space.md }}>
          <PlaceHeader subtitle={me ? tr('Autour de toi') : tr('Active ta position pour voir autour de toi')} />
        </View>
        <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
          <Chip label={tr('Tout')} on={kind === null} onPress={() => setKind(null)} />
          {KIND_ORDER.map((k) => (
            <Chip key={k} label={tr(PLACE_KINDS[k].label)} icon={ICON[k]} iconColor={PLACE_KINDS[k].color} on={kind === k} onPress={() => setKind(kind === k ? null : k)} />
          ))}
        </ScrollView>
        <View style={st.status} pointerEvents="none">
          {zoomedOut ? <Txt v="caption" style={st.pill}>{tr('Zoome pour voir les lieux')}</Txt> : null}
          {!zoomedOut && loading ? <Txt v="caption" style={st.pill}>{tr('Recherche des lieux… (la première fois peut prendre jusqu’à une minute)')}</Txt> : null}
          {!zoomedOut && !loading && failed ? <Txt v="caption" style={st.pill}>{tr('Lieux indisponibles pour l’instant')}</Txt> : null}
          {!zoomedOut && !loading && !failed && view && !shown.length ? <Txt v="caption" style={st.pill}>{tr('Aucun lieu de ce type ici')}</Txt> : null}
        </View>
      </SafeAreaView>

      <View style={st.bottom} pointerEvents="box-none">
        {picked ? (
          <PlaceCard place={picked} me={me} onClose={() => setPicked(null)} />
        ) : (
          <View style={st.row} pointerEvents="box-none">
            <Pressable accessibilityRole="button" onPress={() => router.navigate('/(tabs)/sorties')} style={st.listBtn}>
              <Glyph name="list" size={20} color={colors.onBrand} />
              <Text style={st.listText}>{tr('Voir les sorties')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Me recentrer')} onPress={recenter} style={st.round}>
              <Glyph name="locate" size={22} color={colors.ink} />
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

function PlaceCard({ place, me, onClose }: { place: Place; me: LngLat | null; onClose: () => void }) {
  const look = PLACE_KINDS[place.kind];
  const dist = me ? distanceLabel(distanceM({ lng: me[0], lat: me[1] }, place)) : null;
  const sub = [kindName(place) === tr(place.name) ? null : kindName(place), detailText(place.detail), dist].filter(Boolean).join(' · ');
  return (
    <View style={st.card}>
      <View style={st.cardHead}>
        <View style={[st.cardIcon, { backgroundColor: look.color }]}>
          <Glyph name={place.kind === 'sport' && place.sport ? SPORT_ICON[place.sport] : ICON[place.kind]} size={22} color={colors.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt v="h3" numberOfLines={2}>{tr(place.name)}</Txt>
          {sub ? <Txt v="small" numberOfLines={2}>{sub}</Txt> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={onClose} hitSlop={10}>
          <Glyph name="close" size={22} color={colors.muted} />
        </Pressable>
      </View>
      {place.address ? <Txt v="small" style={st.line}>{place.address}</Txt> : null}
      {place.hours ? <Txt v="small" style={st.line} numberOfLines={2}>{tr('Horaires : {0}', place.hours)}</Txt> : null}
      <View style={st.actions}>
        <Pressable
          accessibilityRole="button"
          style={[st.action, st.actionMain]}
          onPress={() => {
            tap();
            Linking.openURL(directionsUrl(place, Platform.OS)).catch(() => undefined);
          }}
        >
          <Glyph name="navigate" size={18} color={colors.onBrand} />
          <Text style={[st.actionText, { color: colors.onBrand }]}>{tr('Y aller')}</Text>
        </Pressable>
        {place.website ? (
          <Pressable accessibilityRole="button" style={st.action} onPress={() => Linking.openURL(place.website!).catch(() => undefined)}>
            <Glyph name="globe" size={18} color={colors.ink} />
            <Text style={st.actionText}>{tr('Site web')}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  boot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  chips: { gap: 8, paddingHorizontal: space.xl, paddingTop: space.md },
  status: { alignItems: 'flex-start', marginLeft: space.xl, marginTop: 8, minHeight: 22 },
  pill: { backgroundColor: isDark ? 'rgba(43,33,80,0.94)' : 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2, overflow: 'hidden' },
  pin: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white, shadowColor: '#21174A', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  pinOn: { width: 38, height: 38, borderRadius: 19, borderWidth: 3 },
  bottom: { position: 'absolute', left: space.lg, right: space.lg, bottom: TAB_BAR_SPACE - 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  listBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.dark, borderRadius: 999, paddingHorizontal: 22, minHeight: 52 },
  listText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.onBrand },
  round: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', shadowColor: '#21174A', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  card: { backgroundColor: colors.surface, borderRadius: 24, padding: space.lg, gap: 6, shadowColor: '#21174A', shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  line: { color: colors.muted },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingHorizontal: 18, minHeight: 46, backgroundColor: colors.field },
  actionMain: { backgroundColor: colors.dark },
  actionText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
});
