import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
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
import { RewardSheet } from '@/features/today/RewardSheet';
import { useApp, type QuestOutcome } from '@/store/app';
import { colors, fonts, radius, space } from '@/theme';

const initials = (n: string) => n.slice(0, 1).toUpperCase();
const avatarColors = ['#FF5A3C', '#3D7BFF', '#E83F8A', '#1F9D57', '#D99A00'];

function Avatars({ names, size = 26 }: { names: string[]; size?: number }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {names.slice(0, 4).map((n, k) => (
        <View key={n} style={[st.avatar, { width: size, height: size, borderRadius: size / 2, marginLeft: k ? -8 : 0, backgroundColor: avatarColors[n.charCodeAt(0) % avatarColors.length] }]}>
          <Txt v="caption" style={{ color: colors.white, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 }}>{initials(n)}</Txt>
        </View>
      ))}
    </View>
  );
}

export default function Sorties() {
  const [events, setEvents] = useState<IrlEvent[]>([]);
  const [day, setDay] = useState(localDay());
  const [cat, setCat] = useState<EventCategory | null>(null);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<QuestOutcome | null>(null);
  const interested = useApp((s) => s.interested);
  const irlPlans = useApp((s) => s.irlPlans);
  const done = useApp((s) => s.done);
  const toggleInterest = useApp((s) => s.toggleInterest);
  const goToEvent = useApp((s) => s.goToEvent);
  const completeQuest = useApp((s) => s.completeQuest);
  const removeIrlPlan = useApp((s) => s.removeIrlPlan);

  useEffect(() => {
    getEvents().then(setEvents);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(id);
  }, [toast]);

  const days = useMemo(() => Array.from(new Set(events.map((e) => e.day))), [events]);
  const today = localDay();
  const list = useMemo(() => {
    // Une recherche porte sur toute la semaine ; sinon on affiche le jour choisi.
    const base = query.trim() ? events : events.filter((e) => e.day === day);
    const found = searchEvents(base, query);
    return cat ? found.filter((e) => e.category === cat) : found;
  }, [events, day, cat, query]);

  const going = (e: IrlEvent) => irlPlans.some((pl) => pl.eventId === e.id);

  const checkIn = (planId: string) => {
    const r = completeQuest(`irl-${planId}`);
    if (r) {
      success();
      setOutcome(r);
    }
  };

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled" stickyHeaderIndices={[1]}>
        <View>
          <View style={st.titleRow}>
            <View style={{ flex: 1 }}>
              <Txt v="title">Sorties</Txt>
              <Txt v="small">Ce qui se passe près de toi, et qui y va.</Txt>
            </View>
            <Pressable accessibilityRole="button" onPress={() => router.push('/new-plan')} style={st.newBtn}>
              <Glyph name="plus" size={18} color={colors.white} />
              <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>Plan</Txt>
            </Pressable>
          </View>

          {irlPlans.length > 0 && (
            <View style={{ marginTop: space.lg }}>
              <Txt v="h3">Tes plans</Txt>
              {irlPlans.map((pl) => {
                const isToday = pl.day === today;
                const checked = pl.checkedIn || done.includes(`irl-${pl.id}`);
                return (
                  <View key={pl.id} style={st.planCard}>
                    <View style={st.planWhen}>
                      <Txt v="caption" style={{ color: colors.brand, fontFamily: fonts.semibold }}>{dayLabel(pl.day)}</Txt>
                      <Txt v="h3">{whenLabel(pl.time)}</Txt>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Txt v="label" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{pl.title}</Txt>
                      <Txt v="small" numberOfLines={1}>{pl.venue}{pl.friends.length ? ` · avec ${pl.friends.join(', ')}` : ''}</Txt>
                    </View>
                    {isToday && !checked && irlCheckInOpen(pl.time) ? (
                      <Pressable accessibilityRole="button" onPress={() => checkIn(pl.id)} style={st.checkBtn}>
                        <Txt v="caption" style={{ color: colors.white, fontFamily: fonts.semibold }}>J'y suis · +{IRL_XP}</Txt>
                      </Pressable>
                    ) : isToday && !checked ? (
                      <Txt v="caption" style={{ textAlign: 'right' }}>{`Dès ${whenLabel(pl.time - 30)}`}</Txt>
                    ) : checked ? (
                      <Txt v="caption" style={{ color: colors.success, fontFamily: fonts.semibold }}>Fait ✓</Txt>
                    ) : (
                      <Pressable accessibilityRole="button" accessibilityLabel={`Annuler ${pl.title}`} onPress={() => removeIrlPlan(pl.id)} hitSlop={10}>
                        <Txt v="caption">Annuler</Txt>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* Barre de filtres collante */}
        <View style={st.filters}>
          <View style={st.search}>
            <Glyph name="search" size={18} color={colors.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="« gratuit ce soir », « sport avec Karim »…"
              placeholderTextColor="#A7A7B2"
              style={st.searchInput}
              returnKeyType="search"
              accessibilityLabel="Rechercher une sortie"
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} accessibilityLabel="Effacer" hitSlop={10}>
                <Txt v="label" style={{ color: colors.muted }}>✕</Txt>
              </Pressable>
            ) : null}
          </View>
          {!query.trim() && (
            <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
              {days.map((d) => (
                <Pressable key={d} onPress={() => { tap(); setDay(d); }} style={[st.chip, d === day && st.chipOn]}>
                  <Txt v="label" style={[d === day && { color: colors.white }]}>{dayLabel(d)}</Txt>
                </Pressable>
              ))}
            </ScrollView>
          )}
          <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
            {(Object.keys(CATEGORIES) as EventCategory[]).map((c) => {
              const on = cat === c;
              return (
                <Pressable key={c} onPress={() => { tap(); setCat(on ? null : c); }} style={[st.chipSm, on && { backgroundColor: CATEGORIES[c].color + '22', borderColor: CATEGORIES[c].color }]}>
                  <View style={[st.dot, { backgroundColor: CATEGORIES[c].color }]} />
                  <Txt v="caption" style={{ color: colors.ink }}>{CATEGORIES[c].label}</Txt>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <Txt v="caption" style={{ marginTop: space.sm }}>Événements d'exemple. Les vrais agendas arrivent avec la prochaine version.</Txt>

        {list.length === 0 ? (
          <View style={st.empty}>
            <Txt v="h3">Rien ne correspond</Txt>
            <Txt v="small" style={{ marginTop: 4 }}>Essaie un autre jour, ou crée ton propre plan avec tes amis.</Txt>
          </View>
        ) : (
          list.map((e) => {
            const isInt = interested.includes(e.id);
            const isGoing = going(e);
            const c = CATEGORIES[e.category];
            return (
              <View key={e.id} style={st.card}>
                <View style={[st.stripe, { backgroundColor: c.color }]} />
                <View style={{ flex: 1, padding: space.lg }}>
                  <View style={st.cardTop}>
                    <Txt v="caption" style={{ color: c.color, fontFamily: fonts.semibold }}>
                      {c.label}{query.trim() ? ` · ${dayLabel(e.day)}` : ''} · {whenLabel(e.start)}
                    </Txt>
                    <Txt v="caption" style={{ fontFamily: fonts.semibold, color: e.priceEur ? colors.ink : colors.success }}>{priceLabel(e)}</Txt>
                  </View>
                  <Txt v="h3" style={{ marginTop: 2 }}>{e.title}</Txt>
                  <View style={st.place}>
                    <Glyph name="pin" size={14} color={colors.muted} />
                    <Txt v="small">{e.venue} · {e.area}</Txt>
                  </View>
                  <Txt v="small" style={{ marginTop: 4 }}>{e.blurb}</Txt>
                  {e.friendsInterested.length ? (
                    <View style={st.friends}>
                      <Avatars names={e.friendsInterested} />
                      <Txt v="caption" style={{ color: colors.ink }}>{friendsLabel(e.friendsInterested)}</Txt>
                    </View>
                  ) : null}
                  <View style={st.actions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: isInt }}
                      onPress={() => { tap(); toggleInterest(e.id); track('irl_interest', { on: !isInt }); }}
                      style={[st.act, isInt && { borderColor: colors.brand, backgroundColor: colors.brandSoft }]}
                    >
                      <Txt v="label" style={{ color: isInt ? colors.brand : colors.ink }}>{isInt ? 'Intéressé ✓' : 'Intéressé'}</Txt>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        tap();
                        goToEvent(e, e.friendsInterested.slice(0, 2));
                        setToast(e.friendsInterested.length ? `Ajouté à tes plans, ${e.friendsInterested.slice(0, 2).join(' et ')} invité${e.friendsInterested.length > 1 ? 's' : ''}` : 'Ajouté à tes plans');
                      }}
                      disabled={isGoing}
                      style={[st.act, st.actMain, isGoing && { opacity: 0.55 }]}
                    >
                      <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>{isGoing ? "J'y vais ✓" : "J'y vais"}</Txt>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.push({ pathname: '/new-plan', params: { eventId: e.id } })}
                      style={st.act}
                    >
                      <Txt v="label">Inviter</Txt>
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {toast ? (
        <View style={st.toast} pointerEvents="none">
          <Txt v="label" style={{ color: colors.white }}>{toast}</Txt>
        </View>
      ) : null}
      <RewardSheet outcome={outcome} onClose={() => setOutcome(null)} />
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.lg, paddingBottom: space.xxl },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: space.md },
  newBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: 16, minHeight: 44 },
  planCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.brandSoft, borderRadius: radius.lg, padding: 14, marginTop: 10 },
  planWhen: { minWidth: 72 },
  checkBtn: { backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center' },
  filters: { backgroundColor: colors.bg, paddingTop: space.lg, paddingBottom: space.sm },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 48 },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.ink, paddingVertical: 10 },
  chips: { gap: 8, paddingTop: 10 },
  chip: { borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipSm: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line, paddingHorizontal: 12, minHeight: 36 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  empty: { marginTop: space.xl, backgroundColor: colors.card, borderRadius: radius.xl, padding: space.lg },
  card: { flexDirection: 'row', backgroundColor: colors.bg, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.line, marginTop: space.md, overflow: 'hidden' },
  stripe: { width: 5 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  friends: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  avatar: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  act: { borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.pill, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  actMain: { backgroundColor: colors.brand, borderColor: colors.brand },
  toast: { position: 'absolute', left: space.lg, right: space.lg, bottom: space.lg, backgroundColor: colors.ink, borderRadius: radius.pill, paddingVertical: 12, paddingHorizontal: 18, alignItems: 'center' },
});
