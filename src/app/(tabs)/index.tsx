import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BadgeGlyph, Glyph, Ring } from '@/components/brand';
import { CoachButton, CoachLogo } from '@/components/coach';
import { tap } from '@/lib/device';
import { socialEnabled } from '@/lib/social';
import { Appear, PressableScale, useCountUp } from '@/components/motion';
import { Chip } from '@/components/sand';
import { MyPic } from '@/components/profilePic';
import { Avatars } from '@/components/social';
import { QuestTile } from '@/components/quest-tile';
import { StageArt } from '@/components/stage';
import { TAB_BAR_SPACE } from '@/components/tabbar';
import { Card, ProgressBar, Txt } from '@/components/ui';
import { DuoCard } from '@/features/duo/DuoCard';
import { useToday } from '@/features/today/useToday';
import { useTraining } from '@/features/training/useTraining';
import { FreezeNotice } from '@/features/streak/FreezeNotice';
import { HomeWelcome } from '@/features/welcome/HomeWelcome';
import { NextAction } from '@/features/today/NextAction';
import { isDuoQuest } from '@/lib/duo';
import { getEvents, type EventCategory, type IrlEvent } from '@/lib/irl';
import { fmtNumber, fmtTime } from '@/lib/profile';
import { BADGES, localDay, stageName, xpNeeded } from '@/lib/progression';
import { currentWeek } from '@/lib/streaks';
import type { Quest } from '@/lib/types';
import { paywallEnabled } from '@/lib/purchases';
import { useApp } from '@/store/app';
import { useReward } from '@/store/reward';
import { QuestArt } from '@/components/quest-art';
import { DOMAIN_ART } from '@/lib/questArt';
import { colors, type DomainId, domains, fonts, pastel, radius, space } from '@/theme';
import { tr, locale } from '@/i18n/tr';

const FILTERS: (DomainId | 'tout')[] = ['tout', 'corps', 'esprit', 'liens', 'fun'];
/** Quêtes montrées d'abord : trop de choix décourage. Le reste est à un toucher. */
const FIRST = 4;

export default function Today() {
  const profile = useApp((s) => s.profile);
  const plan = useApp((s) => s.plan);
  const coach = useApp((s) => s.coach);
  const xp = useApp((s) => s.xp);
  const level = useApp((s) => s.level);
  const streak = useApp((s) => s.streak);
  const showStreaks = useApp((s) => s.settings.showStreaks);
  const badges = useApp((s) => s.badges);
  const done = useApp((s) => s.done);
  const meals = useApp((s) => s.meals);
  const premium = useApp((s) => s.premium);
  const history = useApp((s) => s.history);
  const irlPlans = useApp((s) => s.irlPlans);
  const completeQuest = useApp((s) => s.completeQuest);
  const rollDay = useApp((s) => s.rollDay);
  const showReward = useReward((s) => s.show);
  const [filter, setFilter] = useState<DomainId | 'tout'>('tout');
  const [all, setAll] = useState(false);
  const [events, setEvents] = useState<IrlEvent[]>([]);
  const scroll = useRef<ScrollViewInstance>(null);
  const refreshFreezes = useApp((s) => s.refreshFreezes);
  // Gels de série : la recharge du lundi se fait à l'ouverture.
  useEffect(() => refreshFreezes(), [refreshFreezes]);
  const bentoY = useRef(0);

  useFocusEffect(useCallback(() => rollDay(), [rollDay]));
  // Visite guidée des onglets : une seule fois, à la première arrivée sur l'accueil.
  const guideSeen = useApp((s) => s.firstRun.guideSeen);
  useEffect(() => {
    if (guideSeen) return;
    const t = setTimeout(() => router.push('/guide'), 600);
    return () => clearTimeout(t);
  }, [guideSeen]);
  useEffect(() => {
    getEvents().then(setEvents);
  }, []);

  const { quests: every, session } = useToday();
  // Les quêtes à deux ont leur propre carte, juste au-dessus.
  const quests = useMemo(() => every.filter((q) => !isDuoQuest(q.id)), [every]);
  // Photo proposée seulement quand on a des amis pour la voir.
  const askPhoto = useApp((s) => !(s.profile.photo || s.profile.photoPath) && s.friendCount > 0);
  // Sans programme importé, la séance guidée suit le split choisi (ou conseillé).
  const training = useTraining();
  const gym = session
    ? { s: session, at: session.at as number | null, imported: true }
    : quests.some((q) => q.id === 'gym')
      ? { s: training.session, at: null, imported: false }
      : null;
  const shown = useMemo(() => {
    const list = filter === 'tout' ? quests : quests.filter((q) => q.domain === filter);
    return [...list.filter((q) => !done.includes(q.id)), ...list.filter((q) => done.includes(q.id))];
  }, [quests, filter, done]);

  const visible = useMemo(() => (all || filter !== 'tout' ? shown : shown.slice(0, FIRST)), [all, filter, shown]);

  // Deux colonnes façon « bento » : chaque carte va dans la colonne la moins haute.
  const columns = useMemo(() => {
    const cols: Quest[][] = [[], []];
    const h = [0, 0];
    visible.forEach((q) => {
      const c = h[0] <= h[1] ? 0 : 1;
      cols[c].push(q);
      // Hauteur estimée : les trois visages prennent moins de place qu'un dessin.
      h[c] += q.id === 'mood' ? 210 : 270;
    });
    return cols;
  }, [visible]);

  const irlCategory = (questId: string): EventCategory => {
    const pl = irlPlans.find((x) => `irl-${x.id}` === questId);
    return events.find((e) => e.id === pl?.eventId)?.category ?? 'soiree';
  };

  const today = localDay();
  const week = currentWeek();
  const doneCount = quests.filter((q) => done.includes(q.id)).length;
  const doneAll = done.length;
  // Une seule petite quête fait la journée ; les autres sont du bonus.
  const won = doneAll > 0;
  const friends = Array.from(new Set(irlPlans.filter((pl) => pl.day >= today).flatMap((pl) => pl.friends)));
  const eaten = meals.reduce((a, m) => a + m.kcal, 0);
  const macros = meals.reduce((a, m) => ({ p: a.p + m.proteinesG, g: a.g + m.glucidesG, l: a.l + m.lipidesG }), { p: 0, g: 0, l: 0 });
  const need = xpNeeded(level);
  const kcalLeft = useCountUp(Math.max(0, plan ? plan.kcal - eaten : 0));
  const dateShort = new Date().toLocaleDateString(locale(), { day: 'numeric', month: 'short' });

  const onQuest = (id: string) => {
    const r = completeQuest(id);
    if (r) showReward(r);
  };

  if (!plan) return null;

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={{ flex: 1 }}>
        <ScrollView ref={scroll} contentContainerStyle={st.body} showsVerticalScrollIndicator={false}>
          {/* En-tête : photo de profil, bonjour et date, coach */}
          <View style={st.header}>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Profil')} onPress={() => router.navigate('/(tabs)/profil')}>
              <MyPic size={54} ring={colors.surface} />
              {showStreaks && streak > 0 ? (
                <View style={st.streakDot} accessibilityLabel={tr('Série de {0} jours', streak)}>
                  <Glyph name="flame" size={11} color={colors.onBrand} />
                  <Text style={st.streakText}>{streak}</Text>
                </View>
              ) : null}
            </Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Txt v="h3" style={{ fontSize: 18 }} numberOfLines={1}>{tr('Salut, {0}', profile.prenom || tr('toi'))}</Txt>
              <Txt v="small" style={{ color: colors.ink }}>{tr('Aujourd\'hui {0}', dateShort)}</Txt>
            </View>
            {/* La place du bouton du coach, posé plus bas par-dessus le défilement. */}
            <View style={st.coachRoom} />
          </View>

          {showStreaks ? <FreezeNotice /> : null}

          {/* Premier passage : bienvenue et première quête à faire */}
          <HomeWelcome first={quests.find((q) => !done.includes(q.id))} onGo={() => scroll.current?.scrollTo({ y: Math.max(0, bentoY.current - 16), animated: true })} />

          {/* Une seule action mise en avant, juste sous l'en-tête. */}
          <NextAction quests={quests} done={done} />

          {/* Une quête par jour avec un ami */}
          {socialEnabled ? <View style={{ marginTop: space.lg }}><DuoCard /></View> : null}

          {/* Défi du jour */}
          <PressableScale scaleTo={0.98} accessibilityRole="button" accessibilityLabel={won ? tr('Défi du jour réussi') : tr('Défi du jour : une petite quête suffit')} onPress={() => router.navigate('/(tabs)/progres')} style={st.challenge}>
            <View style={st.shapeA} />
            <View style={st.shapeB} />
            <View style={st.challengeArt} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={st.challengeHalo} />
              <StageArt level={level} size={140} />
            </View>
            <View style={{ maxWidth: '62%' }}>
              <Text style={st.challengeTitle}>{won ? tr('Défi\nréussi !') : tr('Défi\ndu jour')}</Text>
              <Txt v="small" style={{ color: colors.onPastel, marginTop: 6 }}>
                {won ? tr('C’est gagné pour aujourd’hui. Le reste, c’est du bonus.') : tr('Une seule petite quête suffit.')}
              </Txt>
              <View style={st.challengeRow}>
                {friends.length ? <Avatars names={friends.slice(0, 3)} size={30} /> : null}
                {friends.length > 3 ? (
                  <View style={st.more}><Text style={st.moreText}>+{friends.length - 3}</Text></View>
                ) : null}
              </View>
            </View>
          </PressableScale>

          {/* Semaine */}
          <View style={st.week}>
            {week.map((d) => {
              const active = (history[d.day] ?? 0) > 0;
              const outing = irlPlans.some((pl) => pl.day === d.day);
              const on = d.isToday;
              return (
                <Pressable
                  key={d.day}
                  accessibilityRole="button"
                  accessibilityLabel={`${d.label} ${d.date}${active ? tr(', journée active') : ''}${outing ? tr(', une sortie prévue') : ''}`}
                  accessibilityState={{ selected: on }}
                  onPress={() => outing && router.navigate('/(tabs)/sorties')}
                  style={[st.day, on && st.dayOn]}
                >
                  <View style={[st.dayDot, { backgroundColor: outing ? colors.accent : active ? (on ? colors.onBrand : colors.ink) : 'transparent' }]} />
                  <Text style={[st.dayLabel, on && { color: colors.onBrand }]}>{d.label}</Text>
                  <Text style={[st.dayNum, on && { color: colors.onBrand }]}>{d.date}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Ton plan */}
          <View style={st.planHead}>
            <Txt v="title" style={{ fontSize: 26, lineHeight: 32 }} accessibilityRole="header">{tr('Ton plan')}</Txt>
            <Txt v="small">{tr('{0} sur {1} faites', doneCount, quests.length)}</Txt>
          </View>
          <ScrollView horizontal style={{ flexGrow: 0, marginHorizontal: -space.xl }} showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
            {FILTERS.map((f) => {
              const count = f === 'tout' ? quests.length : quests.filter((q) => q.domain === f).length;
              if (f !== 'tout' && !count) return null;
              return (
                <Chip
                  key={f}
                  on={f === filter}
                  label={f === 'tout' ? tr('Tout') : domains[f].label}
                  count={count}
                  art={f === 'tout' ? undefined : <QuestArt id={DOMAIN_ART[f]} height={28} />}
                  onPress={() => setFilter(f)}
                />
              );
            })}
          </ScrollView>

          {shown.length ? (
            <View style={st.bento} onLayout={(e) => (bentoY.current = e.nativeEvent.layout.y)}>
              {columns.map((col, c) => (
                <View key={c} style={st.col}>
                  {col.map((q, i) => (
                    <Appear key={q.id} index={i * 2 + c}>
                      <QuestTile q={q} tall done={done.includes(q.id)} category={irlCategory(q.id)} onDone={() => onQuest(q.id)} />
                    </Appear>
                  ))}
                </View>
              ))}
            </View>
          ) : (
            <Card style={{ marginTop: space.md }}>
              <Txt v="h3">{tr('Rien dans ce domaine aujourd’hui')}</Txt>
              <Txt v="small" style={{ marginTop: 4 }}>{tr('Ajoute un objectif dans Profil pour recevoir des quêtes ici.')}</Txt>
            </Card>
          )}

          {visible.length < shown.length ? (
            <PressableScale accessibilityRole="button" onPress={() => (tap(), setAll(true))} style={st.seeAll}>
              <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('Voir les {0} autres', shown.length - visible.length)}</Txt>
            </PressableScale>
          ) : null}

          {/* Coach */}
          <PressableScale accessibilityRole="button" onPress={() => router.push('/coach')} style={st.coach}>
            <CoachLogo size={38} />
            <View style={{ flex: 1 }}>
              <Txt v="caption" style={{ fontFamily: fonts.semibold }}>{tr('Ton coach')}</Txt>
              <Txt v="body" style={{ fontSize: 15, lineHeight: 22 }}>{coach}</Txt>
              <Txt v="caption" style={{ color: colors.accent, marginTop: 6 }}>{tr('Demande au coach…')}</Txt>
            </View>
          </PressableScale>

          {/* Sans photo et avec des amis, on propose d'en ajouter une (jamais obligatoire). */}
          {!askPhoto ? null : (
            <PressableScale accessibilityRole="button" onPress={() => router.push('/photo')} style={st.avatarCard}>
              <MyPic size={56} />
              <View style={{ flex: 1 }}>
                <Txt v="h3" style={{ color: colors.onPastel }}>{tr('Ajoute ta photo de profil')}</Txt>
                <Txt v="small" style={{ color: colors.onPastel }}>{tr('Tes amis te reconnaîtront tout de suite. C’est facultatif.')}</Txt>
              </View>
              <Glyph name="next" size={22} color={colors.onPastel} />
            </PressableScale>
          )}

          {/* Niveau */}
          <Card style={[st.card, st.level]}>
            <Ring value={xp / need} size={84} stroke={8}>
              <Txt v="h2" style={{ lineHeight: 28 }}>{level}</Txt>
            </Ring>
            <View style={{ flex: 1 }}>
              <Txt v="caption">{tr('Niveau {0}', level)}</Txt>
              <Txt v="h3">{stageName(level)}</Txt>
              <Txt v="label" style={{ color: colors.accent, fontFamily: fonts.semibold }}>{xp} / {need} XP</Txt>
              <View style={st.badges}>
                {badges.map((b) => (
                  <View key={b} style={[st.badge, { backgroundColor: BADGES[b].color }]} accessibilityLabel={BADGES[b].label}>
                    <BadgeGlyph id={b} size={13} />
                  </View>
                ))}
              </View>
            </View>
          </Card>

          {/* Séance du jour */}
          {gym && gym.s.exercises.length > 0 ? (
            <Card style={st.card}>
              <View style={st.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Txt v="caption">{gym.imported ? tr('Séance du jour') : training.split.name} · {profile.salle.nom || tr('Salle')}</Txt>
                  <Txt v="h3">{gym.s.name}</Txt>
                </View>
                {gym.at !== null ? <View style={st.timePill}><Txt v="label" style={{ color: colors.onBrand, fontFamily: fonts.semibold }}>{fmtTime(gym.at)}</Txt></View> : null}
              </View>
              {gym.s.exercises.slice(0, 6).map((e) => (
                <View key={e.name} style={st.exRow}>
                  <Txt v="body" style={{ flex: 1, fontSize: 15 }}>{e.name}</Txt>
                  <Txt v="label" style={{ fontFamily: fonts.semibold }}>{e.sets ? `${e.sets} × ${e.reps ?? '?'}` : e.reps ?? ''}</Txt>
                </View>
              ))}
              {gym.imported ? null : (
                <Pressable accessibilityRole="button" onPress={() => router.push('/programme')} style={st.programLink}>
                  <Glyph name="calendar" size={16} color={colors.accent} />
                  <Txt v="label" style={{ color: colors.accent, fontFamily: fonts.semibold }}>{tr('Mon programme et mes splits')}</Txt>
                </Pressable>
              )}
              <PressableScale accessibilityRole="button" onPress={() => router.push('/seance')} style={st.startBtn}>
                <Glyph name="play" size={18} color={colors.onBrand} />
                <Txt v="label" style={{ color: colors.onBrand, fontFamily: fonts.semibold }}>{done.includes('gym') ? tr('Refaire la séance') : tr('Commencer la séance')}</Txt>
              </PressableScale>
            </Card>
          ) : null}

          {/* Calories */}
          <Card style={st.card}>
            <View style={st.rowBetween}>
              <View>
                <Txt v="caption">{tr('Calories · objectif {0} kcal', fmtNumber(plan.kcal))}</Txt>
                <Txt v="display">{fmtNumber(Math.max(0, kcalLeft))}</Txt>
                <Txt v="small">{tr('kcal restantes')}</Txt>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={tr('Ajouter un repas')} onPress={() => router.push('/add-meal')} style={st.addMeal}>
                <Glyph name="plus" size={24} color={colors.onBrand} />
              </Pressable>
            </View>
            <View style={{ marginTop: space.md }}>
              <ProgressBar value={eaten / plan.kcal} color={domains.corps.color} />
            </View>
            <View style={st.macros}>
              {[
                ['Protéines', macros.p, plan.proteinesG, domains.corps.color],
                ['Glucides', macros.g, plan.glucidesG, domains.esprit.color],
                ['Lipides', macros.l, plan.lipidesG, domains.fun.color],
              ].map(([l, v, t, c]) => (
                <View key={l as string} style={{ flex: 1 }}>
                  <Txt v="caption">{l as string}</Txt>
                  <Txt v="label" style={{ fontFamily: fonts.semibold }}>{Math.round(v as number)} / {t as number} g</Txt>
                  <View style={{ marginTop: 4 }}><ProgressBar value={(v as number) / (t as number)} color={c as string} height={5} /></View>
                </View>
              ))}
            </View>
            {!premium && paywallEnabled ? (
              <Pressable onPress={() => router.push('/paywall')} style={st.premiumHint}>
                <Glyph name="lock" size={16} color={colors.accent} />
                <Txt v="caption" style={{ color: colors.accent, flex: 1 }}>{tr('Scan photo et saisie vocale avec Premium')}</Txt>
              </Pressable>
            ) : null}
          </Card>
        </ScrollView>
        <CoachButton style={st.coachBtn} />
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: TAB_BAR_SPACE },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  seeAll: { minHeight: 52, borderRadius: 999, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginTop: space.md },
  coachRoom: { width: 56, height: 56 },
  coachBtn: { top: space.md, right: space.xl },
  streakDot: { position: 'absolute', bottom: -4, right: -6, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: colors.dark, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1, borderWidth: 2, borderColor: colors.bg },
  streakText: { color: colors.onBrand, fontSize: 11, lineHeight: 14, fontFamily: fonts.semibold },
  challenge: { marginTop: space.xl, backgroundColor: pastel.lilas, borderRadius: 32, padding: 22, minHeight: 200, overflow: 'hidden', justifyContent: 'center' },
  challengeArt: { position: 'absolute', right: -6, top: 0, bottom: 0, width: 160, alignItems: 'center', justifyContent: 'center' },
  shapeA: { position: 'absolute', right: -46, bottom: -58, width: 168, height: 168, borderRadius: 84, backgroundColor: pastel.violet },
  shapeB: { position: 'absolute', right: 128, top: -34, width: 78, height: 78, borderRadius: 39, backgroundColor: pastel.iris },
  challengeHalo: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.35)' },
  challengeTitle: { fontFamily: fonts.bold, fontSize: 32, lineHeight: 36, color: colors.onPastel, letterSpacing: -0.5 },
  challengeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  more: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginLeft: -14, borderWidth: 2, borderColor: colors.white },
  moreText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.onBrand },
  week: { flexDirection: 'row', gap: 6, marginTop: space.xl },
  day: { flex: 1, minHeight: 86, borderRadius: 999, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 8 },
  dayOn: { backgroundColor: colors.dark, borderColor: colors.accent },
  dayDot: { width: 6, height: 6, borderRadius: 3, marginBottom: 2 },
  dayLabel: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 18, color: colors.muted },
  dayNum: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 22, color: colors.ink },
  planHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: space.xxl },
  chips: { gap: 8, paddingHorizontal: space.xl, paddingTop: space.md },
  bento: { flexDirection: 'row', gap: 12, marginTop: space.lg },
  col: { flex: 1, gap: 12 },
  card: { marginTop: space.md },
  coach: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: space.xxl, borderRadius: radius.xl, padding: space.lg, backgroundColor: colors.surface },
  avatarCard: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: radius.xl, padding: 14, marginTop: space.md, backgroundColor: pastel.mauve },
  level: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 6 },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  timePill: { backgroundColor: colors.dark, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.line, marginTop: 4 },
  macros: { flexDirection: 'row', gap: 14, marginTop: space.lg },
  programLink: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: space.md, minHeight: 32 },
  startBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.dark, borderRadius: 999, minHeight: 52, marginTop: space.md },
  addMeal: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  premiumHint: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.line },
});
