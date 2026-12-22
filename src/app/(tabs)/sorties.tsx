import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { Appear } from '@/components/motion';
import { CATEGORY_LOOK, EventRow } from '@/components/outings';
import { Chip, PlaceHeader, RoundButton, SectionHead } from '@/components/sand';
import { TAB_BAR_SPACE } from '@/components/tabbar';
import { Avatars } from '@/components/social';
import { Txt } from '@/components/ui';
import { success } from '@/lib/device';
import {
  CATEGORIES,
  IRL_XP,
  dayLabel,
  getEvents,
  irlCheckInOpen,
  popularWithFriends,
  recommend,
  searchEvents,
  whenLabel,
  type EventCategory,
  type IrlEvent,
  NO_PHONE_IDEAS,
} from '@/lib/irl';
import { localDay } from '@/lib/progression';
import { useApp } from '@/store/app';
import { useReward } from '@/store/reward';
import { colors, fonts, pastel, radius, space } from '@/theme';
import { tr } from '@/i18n/tr';

const PREVIEW = 3;

export default function Sorties() {
  const [events, setEvents] = useState<IrlEvent[]>([]);
  const [cat, setCat] = useState<EventCategory | null>(null);
  const [query, setQuery] = useState('');
  const [allReco, setAllReco] = useState(false);
  const [allFriends, setAllFriends] = useState(false);
  const showReward = useReward((s) => s.show);
  const interested = useApp((s) => s.interested);
  const irlPlans = useApp((s) => s.irlPlans);
  const done = useApp((s) => s.done);
  const completeQuest = useApp((s) => s.completeQuest);

  useEffect(() => {
    getEvents().then(setEvents);
  }, []);

  const today = localDay();
  const searching = query.trim().length > 0;
  const filt = (l: IrlEvent[]) => (cat ? l.filter((e) => e.category === cat) : l);
  // Le compilateur React mémorise déjà ces calculs.
  const going = irlPlans.map((pl) => pl.eventId).filter((id): id is string => !!id);
  const reco = filt(recommend(events, interested, going, today));
  const friends = filt(popularWithFriends(events, today));
  const results = filt(searchEvents(events.filter((e) => e.day >= today), query));

  const meet = irlPlans.find((pl) => pl.noPhone && !pl.checkedIn && pl.day >= today) ?? null;
  const checkIn = (planId: string) => {
    const r = completeQuest(`irl-${planId}`);
    if (r) {
      success();
      showReward(r);
    }
  };

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <PlaceHeader />

        <View style={st.searchRow}>
          <View style={st.search}>
            <Glyph name="search" size={20} color={colors.ink} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={tr('Gratuit ce soir, sport avec Karim…')}
              placeholderTextColor={colors.muted}
              style={st.searchInput}
              returnKeyType="search"
              accessibilityLabel={tr('Rechercher une sortie, par exemple gratuit ce soir')}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel={tr('Effacer')} hitSlop={10}>
                <Glyph name="close" size={18} color={colors.muted} />
              </Pressable>
            ) : null}
          </View>
          <RoundButton icon="plus" label={tr('Créer un plan')} onPress={() => router.push('/new-plan')} dark size={52} />
        </View>

        <View style={st.cats}>
          {(Object.keys(CATEGORIES) as EventCategory[]).map((c) => (
            <Chip
              key={c}
              label={CATEGORIES[c].label}
              icon={CATEGORY_LOOK[c].icon}
              iconColor={CATEGORIES[c].color}
              on={cat === c}
              onPress={() => setCat(cat === c ? null : c)}
            />
          ))}
        </View>

        {/* Le rendez-vous de la semaine : une idée simple, sans téléphone. */}
        {!searching && !cat ? (
          <View style={st.noPhone}>
            <Txt v="h3" style={{ color: colors.onPastel }}>{meet ? tr('Ton rendez-vous sans téléphone est prévu') : tr('Un rendez-vous sans téléphone par semaine')}</Txt>
            <Txt v="small" style={{ color: colors.onPastelMuted, marginTop: 4 }}>
              {meet ? tr('« {0} » · {1} à {2}. Rangez vos téléphones en arrivant.', meet.title, dayLabel(meet.day), whenLabel(meet.time)) : tr('Choisis une idée, un jour, et envoie l’invitation. Les téléphones restent dans les poches.')}
            </Txt>
            {meet ? null : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -20, marginTop: 14 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
                {NO_PHONE_IDEAS.map((i) => (
                  <Pressable key={i.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/new-plan', params: { idea: i.id } })} style={st.idea}>
                    <Txt v="label" style={{ color: colors.onPastel, fontFamily: fonts.semibold }}>{i.title}</Txt>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>
        ) : null}

        {/* Tes plans : le check-in « J'y suis » s'ouvre 30 min avant. */}
        {irlPlans.length > 0 && !searching ? (
          <>
            <View style={st.sectionGap}><SectionHead title={tr('Tes plans')} /></View>
            <View style={st.list}>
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
                      <Txt v="small" numberOfLines={1}>{pl.noPhone ? tr('{0} · sans téléphone', pl.venue) : pl.venue}</Txt>
                      {pl.friends.length ? <View style={{ marginTop: 6 }}><Avatars names={pl.friends} size={22} /></View> : null}
                    </View>
                    {open ? (
                      <Pressable accessibilityRole="button" onPress={() => checkIn(pl.id)} style={st.checkBtn}>
                        <Txt v="caption" style={{ color: colors.white, fontFamily: fonts.semibold }}>{tr('J’y suis · +{0}', IRL_XP)}</Txt>
                      </Pressable>
                    ) : checked ? (
                      <Txt v="caption" style={{ color: colors.success, fontFamily: fonts.semibold }}>{tr('Fait ✓')}</Txt>
                    ) : isToday ? (
                      <Txt v="caption">{tr('Dès {0}', whenLabel(pl.time - 30))}</Txt>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        {searching ? (
          <>
            <View style={st.sectionGap}><SectionHead title={tr('{0} résultat{1}', results.length, results.length > 1 ? 's' : '')} /></View>
            <View style={st.list}>
              {results.map((e, i) => <Appear key={e.id} index={i}><EventRow e={e} /></Appear>)}
            </View>
          </>
        ) : (
          <>
            <View style={st.sectionGap}>
              <SectionHead title={tr('Recommandé pour toi')} onMore={reco.length > PREVIEW ? () => setAllReco((v) => !v) : undefined} moreLabel={allReco ? tr('Voir moins') : tr('Tout voir')} />
            </View>
            <View style={st.list}>
              {reco.length ? (
                (allReco ? reco : reco.slice(0, PREVIEW)).map((e, i) => <Appear key={e.id} index={i}><EventRow e={e} /></Appear>)
              ) : (
                <View style={st.empty}>
                  <Txt v="h3">{tr('Rien dans cette catégorie')}</Txt>
                  <Txt v="small" style={{ marginTop: 4 }}>{tr('Essaie une autre catégorie, ou crée ton propre plan.')}</Txt>
                </View>
              )}
            </View>

            {friends.length ? (
              <>
                <View style={st.sectionGap}>
                  <SectionHead title={tr('Populaire chez tes amis')} onMore={friends.length > PREVIEW ? () => setAllFriends((v) => !v) : undefined} moreLabel={allFriends ? tr('Voir moins') : tr('Tout voir')} />
                </View>
                <View style={st.list}>
                  {(allFriends ? friends : friends.slice(0, PREVIEW)).map((e, i) => <Appear key={e.id} index={i}><EventRow e={e} /></Appear>)}
                </View>
              </>
            ) : null}
          </>
        )}
        <Txt v="caption" style={{ marginTop: space.xl, textAlign: 'center' }}>{tr('Événements et amis d’exemple. Les vrais agendas arrivent avec la prochaine version.')}</Txt>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: TAB_BAR_SPACE },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: space.xl },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 18, minHeight: 52 },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.ink, paddingVertical: 10 },
  cats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: space.lg },
  noPhone: { backgroundColor: pastel.lavender, borderRadius: 28, padding: 20, marginTop: space.xl, overflow: 'hidden' },
  idea: { minHeight: 46, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.72)', paddingHorizontal: 16, justifyContent: 'center' },
  sectionGap: { marginTop: space.xxl },
  list: { gap: 12, marginTop: space.md },
  planCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 28, padding: 10 },
  planDate: { backgroundColor: colors.dark, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 10, minWidth: 84 },
  checkBtn: { backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center' },
  empty: { borderRadius: 28, backgroundColor: colors.surface, padding: space.lg },
});
