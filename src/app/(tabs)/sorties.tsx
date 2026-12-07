import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { Avatars, HeartButton } from '@/components/social';
import { Aurora } from '@/components/aurora';
import { Glass, GlassBg, glassHost } from '@/components/glass';
import { Scene } from '@/components/scene';
import { Appear, PressableScale } from '@/components/motion';
import { Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { success, tap } from '@/lib/device';
import {
  CATEGORIES,
  IRL_XP,
  dayLabel,
  friendsLabel,
  getEvents,
  irlCheckInOpen,
  priceLabel,
  searchEvents,
  whenLabel,
  type EventCategory,
  type IrlEvent,
} from '@/lib/irl';
import { localDay } from '@/lib/progression';
import { useApp } from '@/store/app';
import { useReward } from '@/store/reward';
import { colors, fonts, radius, shadow, space } from '@/theme';

export default function Sorties() {
  const { width } = useWindowDimensions();
  const [events, setEvents] = useState<IrlEvent[]>([]);
  const [day, setDay] = useState(localDay());
  const [cat, setCat] = useState<EventCategory | null>(null);
  const [showCats, setShowCats] = useState(false);
  const [query, setQuery] = useState('');
  const showReward = useReward((s) => s.show);
  const interested = useApp((s) => s.interested);
  const irlPlans = useApp((s) => s.irlPlans);
  const done = useApp((s) => s.done);
  const toggleInterest = useApp((s) => s.toggleInterest);
  const completeQuest = useApp((s) => s.completeQuest);

  useEffect(() => {
    getEvents().then(setEvents);
  }, []);

  const days = useMemo(() => Array.from(new Set(events.map((e) => e.day))), [events]);
  const today = localDay();
  const searching = query.trim().length > 0;
  const filt = (l: IrlEvent[]) => (cat ? l.filter((e) => e.category === cat) : l);
  const featured = useMemo(() => filt(events.filter((e) => e.day === day)), [events, day, cat]);
  const later = useMemo(() => filt(events.filter((e) => e.day > day)).slice(0, 8), [events, day, cat]);
  const results = useMemo(() => filt(searchEvents(events, query)), [events, query, cat]);
  const cardW = Math.min(width - 64, 380);

  const heart = (e: IrlEvent) => {
    tap();
    toggleInterest(e.id);
    track('irl_interest', { on: !interested.includes(e.id) });
  };

  const checkIn = (planId: string) => {
    const r = completeQuest(`irl-${planId}`);
    if (r) {
      success();
      showReward(r);
    }
  };

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <Aurora />
      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={st.header}>
          <View style={{ flex: 1 }}>
            <Txt v="title">Sorties</Txt>
            <Txt v="small">Ce qui se passe près de toi, et qui y va.</Txt>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Créer un plan" onPress={() => router.push('/new-plan')} style={st.roundDark}>
            <Glyph name="plus" size={22} color={colors.white} />
          </Pressable>
        </View>

        <View style={st.searchRow}>
          <View style={[st.search, glassHost]}>
            <GlassBg />
            <Glyph name="search" size={20} color={colors.dark} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Rechercher"
              placeholderTextColor={colors.muted}
              style={st.searchInput}
              returnKeyType="search"
              accessibilityLabel="Rechercher une sortie, par exemple gratuit ce soir"
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} accessibilityLabel="Effacer" hitSlop={10}>
                <Txt v="label" style={{ color: colors.muted }}>✕</Txt>
              </Pressable>
            ) : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Filtres" accessibilityState={{ expanded: showCats }} onPress={() => { tap(); setShowCats((v) => !v); }} style={[st.searchBtn, cat && { backgroundColor: CATEGORIES[cat].color }]}>
            <Glyph name="filters" size={22} color={colors.white} />
          </Pressable>
        </View>

        {showCats || cat ? (
          <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
            {(Object.keys(CATEGORIES) as EventCategory[]).map((c) => {
              const on = cat === c;
              return (
                <Pressable key={c} onPress={() => { tap(); setCat(on ? null : c); }} style={[st.chip, glassHost, on && st.chipOn]}>
                  {on ? null : <GlassBg />}
                  <View style={[st.dot, { backgroundColor: CATEGORIES[c].color }]} />
                  <Txt v="label" style={[on && { color: colors.white }]}>{CATEGORIES[c].label}</Txt>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {/* Plans */}
        {irlPlans.length > 0 && !searching && (
          <>
            <Txt v="h2" style={st.h}>Tes plans</Txt>
            {irlPlans.map((pl) => {
              const isToday = pl.day === today;
              const checked = pl.checkedIn || done.includes(`irl-${pl.id}`);
              const open = isToday && !checked && irlCheckInOpen(pl.time);
              return (
                <View key={pl.id} style={st.planCard}>
                  <View style={st.planDate}>
                    <Txt v="caption" style={{ color: 'rgba(255,255,255,0.75)' }}>{dayLabel(pl.day)}</Txt>
                    <Txt v="h3" style={{ color: colors.white }}>{whenLabel(pl.time)}</Txt>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt v="label" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{pl.title}</Txt>
                    <Txt v="small" numberOfLines={1}>{pl.venue}</Txt>
                    {pl.friends.length ? <View style={{ marginTop: 6 }}><Avatars names={pl.friends} size={22} /></View> : null}
                  </View>
                  {open ? (
                    <Pressable accessibilityRole="button" onPress={() => checkIn(pl.id)} style={st.checkBtn}>
                      <Txt v="caption" style={{ color: colors.white, fontFamily: fonts.semibold }}>J'y suis · +{IRL_XP}</Txt>
                    </Pressable>
                  ) : checked ? (
                    <Txt v="caption" style={{ color: colors.success, fontFamily: fonts.semibold }}>Fait ✓</Txt>
                  ) : isToday ? (
                    <Txt v="caption">{`Dès ${whenLabel(pl.time - 30)}`}</Txt>
                  ) : null}
                </View>
              );
            })}
          </>
        )}

        {searching ? (
          <>
            <Txt v="h2" style={st.h}>{results.length} résultat{results.length > 1 ? 's' : ''}</Txt>
            {results.map((e, i) => <Appear key={e.id} index={i}><EventCard e={e} on={interested.includes(e.id)} onHeart={() => heart(e)} withDay /></Appear>)}
          </>
        ) : (
          <>
            <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={[st.chips, { paddingTop: space.xl }]}>
              {days.map((d) => (
                <Pressable key={d} onPress={() => { tap(); setDay(d); }} style={[st.chip, glassHost, d === day && st.chipOn]}>
                  {d === day ? null : <GlassBg />}
                  <Txt v="label" style={[d === day && { color: colors.white }]}>{dayLabel(d)}</Txt>
                </Pressable>
              ))}
            </ScrollView>

            <ScrollView
              horizontal
              style={{ flexGrow: 0, marginHorizontal: -space.lg }}
              contentContainerStyle={{ paddingHorizontal: space.lg, gap: 12, paddingTop: space.lg, paddingBottom: 6 }}
              showsHorizontalScrollIndicator={false}
              snapToInterval={cardW + 12}
              decelerationRate="fast"
            >
              {featured.length ? (
                featured.map((e, i) => <Appear key={e.id} index={i}><BigEventCard e={e} width={cardW} on={interested.includes(e.id)} onHeart={() => heart(e)} /></Appear>)
              ) : (
                <View style={[st.empty, { width: cardW }]}>
                  <Txt v="h3">Rien ce jour-là</Txt>
                  <Txt v="small" style={{ marginTop: 4 }}>Essaie un autre jour, ou crée ton propre plan.</Txt>
                </View>
              )}
            </ScrollView>

            {later.length ? (
              <>
                <View style={st.sectionHead}>
                  <Txt v="h2">Plus tard cette semaine</Txt>
                </View>
                {later.map((e, i) => <Appear key={e.id} index={i}><EventCard e={e} on={interested.includes(e.id)} onHeart={() => heart(e)} withDay /></Appear>)}
              </>
            ) : null}
          </>
        )}
        <Txt v="caption" style={{ marginTop: space.lg, textAlign: 'center' }}>Événements et amis d'exemple. Les vrais agendas arrivent avec la prochaine version.</Txt>
      </ScrollView>
    </SafeAreaView>
  );
}

function BigEventCard({ e, width, on, onHeart }: { e: IrlEvent; width: number; on: boolean; onHeart: () => void }) {
  return (
    <Scene kind={e.category} shade style={[st.big, { width }]}>
      <View style={st.bigTop}>
        <HeartButton on={on} onPress={onHeart} />
      </View>
      <View style={{ flex: 1 }} />
      <View style={{ paddingHorizontal: 20 }}>
        <Txt v="small" style={{ color: 'rgba(255,255,255,0.85)' }}>{CATEGORIES[e.category].label} · {whenLabel(e.start)} · {e.area}</Txt>
        <Txt v="title" style={{ color: colors.white, marginTop: 2 }} numberOfLines={2}>{e.title}</Txt>
        <View style={st.bigMeta}>
          <Glass tone="dark" clear style={st.glassChip}><Txt v="caption" style={{ color: colors.white, fontFamily: fonts.semibold }}>{priceLabel(e)}</Txt></Glass>
          {e.friendsInterested.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Avatars names={e.friendsInterested} size={22} ring="rgba(255,255,255,0.9)" />
              <Txt v="caption" style={{ color: 'rgba(255,255,255,0.9)' }}>{e.friendsInterested.length} ami{e.friendsInterested.length > 1 ? 's' : ''}</Txt>
            </View>
          ) : null}
        </View>
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/event/[id]', params: { id: e.id } })} style={{ margin: 14, marginTop: 16 }}>
        <Glass tone="dark" style={st.pill}>
          <Txt v="label" style={{ color: colors.white, flex: 1, textAlign: 'center', fontFamily: fonts.semibold }}>Voir plus</Txt>
          <View style={st.pillArrow}><Glyph name="next" size={22} color={colors.dark} /></View>
        </Glass>
      </Pressable>
    </Scene>
  );
}

function EventCard({ e, on, onHeart, withDay }: { e: IrlEvent; on: boolean; onHeart: () => void; withDay?: boolean }) {
  return (
    <PressableScale scaleTo={0.98} accessibilityRole="button" onPress={() => router.push({ pathname: '/event/[id]', params: { id: e.id } })} style={[st.card, glassHost]}>
      <GlassBg radius={28} />
      <Scene kind={e.category} style={st.cardImg}>
        <View style={{ alignItems: 'flex-end', padding: 10 }}>
          <HeartButton on={on} onPress={onHeart} size={40} />
        </View>
      </Scene>
      <View style={st.cardBody}>
        <View style={{ flex: 1 }}>
          <Txt v="h3" numberOfLines={1}>{e.title}</Txt>
          <Txt v="small" numberOfLines={1}>{withDay ? `${dayLabel(e.day)} · ` : ''}{whenLabel(e.start)} · {priceLabel(e)}</Txt>
          {e.friendsInterested.length ? <Txt v="caption" style={{ marginTop: 4, color: colors.ink }}>{friendsLabel(e.friendsInterested)}</Txt> : <Txt v="caption" style={{ marginTop: 4 }}>{e.venue} · {e.area}</Txt>}
        </View>
        <View style={st.arrowDark}><Glyph name="arrow" size={22} color={colors.white} /></View>
      </View>
    </PressableScale>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.lg, paddingBottom: 130 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: space.md },
  roundDark: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: space.xl },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 20, minHeight: 60, ...shadow },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.ink, paddingVertical: 12 },
  searchBtn: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  chips: { gap: 8, paddingTop: space.md },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 18, minHeight: 44 },
  chipOn: { backgroundColor: colors.dark },
  dot: { width: 8, height: 8, borderRadius: 4 },
  h: { marginTop: space.xxl, marginBottom: space.sm },
  sectionHead: { marginTop: space.xxl, marginBottom: space.xs },
  planCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 10, marginTop: 10, ...shadow },
  planDate: { backgroundColor: colors.dark, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, minWidth: 84 },
  checkBtn: { backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center' },
  big: { height: 440, borderRadius: 32, ...shadow },
  bigTop: { alignItems: 'flex-end', padding: 16 },
  bigMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  glassChip: { paddingHorizontal: 10, paddingVertical: 4 },
  pill: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, padding: 6, minHeight: 64 },
  pillArrow: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  heart: { backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  empty: { height: 200, borderRadius: 28, backgroundColor: colors.surface, padding: space.lg, justifyContent: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 28, padding: 10, marginTop: space.md, ...shadow },
  cardImg: { height: 180, borderRadius: 22 },
  cardBody: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, paddingTop: 12, paddingBottom: 6 },
  arrowDark: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
});
