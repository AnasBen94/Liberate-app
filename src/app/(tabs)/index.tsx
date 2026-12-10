import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarView, useMyAvatar } from '@/components/avatar';
import { AppIcon, BadgeGlyph, Glyph, Ring, type GlyphName } from '@/components/brand';
import { ILLUS_FOR, ILLUS_SCALE, IllusBackdrop, Illustration } from '@/components/illustrations';
import { Appear, PressableScale, useCountUp } from '@/components/motion';
import { Poster } from '@/components/outings';
import { Chip, Meta, RoundButton, Xp } from '@/components/sand';
import { Scene } from '@/components/scene';
import { Card, ProgressBar, Txt } from '@/components/ui';
import { sceneForQuest } from '@/features/today/sceneFor';
import { useToday } from '@/features/today/useToday';
import { useTraining } from '@/features/training/useTraining';
import { success, tap } from '@/lib/device';
import { fmtNumber, fmtTime } from '@/lib/profile';
import { getEvents, type EventCategory, type IrlEvent } from '@/lib/irl';
import { BADGES, localDay, stageName, xpNeeded } from '@/lib/progression';
import { currentWeek } from '@/lib/streaks';
import type { Quest } from '@/lib/types';
import { useApp } from '@/store/app';
import { useReward } from '@/store/reward';
import { colors, domains, fonts, radius, space, type DomainId } from '@/theme';

const FILTERS: (DomainId | 'tout')[] = ['tout', 'corps', 'esprit', 'liens', 'fun'];
const DOMAIN_ICON: Record<DomainId, GlyphName> = { corps: 'dumbbell', esprit: 'book', liens: 'heart', fun: 'spark' };

export default function Today() {
  const profile = useApp((s) => s.profile);
  const plan = useApp((s) => s.plan);
  const coach = useApp((s) => s.coach);
  const xp = useApp((s) => s.xp);
  const level = useApp((s) => s.level);
  const streak = useApp((s) => s.streak);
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
  const [events, setEvents] = useState<IrlEvent[]>([]);

  useFocusEffect(useCallback(() => rollDay(), [rollDay]));
  useEffect(() => {
    getEvents().then(setEvents);
  }, []);
  // Catégorie de chaque sortie prévue, pour colorer son affiche dans la liste.
  const irlCategory = (questId: string): EventCategory => {
    const pl = irlPlans.find((x) => `irl-${x.id}` === questId);
    return events.find((e) => e.id === pl?.eventId)?.category ?? 'soiree';
  };

  const { quests, session } = useToday();
  const avatar = useMyAvatar();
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

  const today = localDay();
  const week = currentWeek();
  const doneCount = quests.filter((q) => done.includes(q.id)).length;
  const eaten = meals.reduce((a, m) => a + m.kcal, 0);
  const macros = meals.reduce((a, m) => ({ p: a.p + m.proteinesG, g: a.g + m.glucidesG, l: a.l + m.lipidesG }), { p: 0, g: 0, l: 0 });
  const need = xpNeeded(level);
  const kcalLeft = useCountUp(Math.max(0, plan ? plan.kcal - eaten : 0));
  const dateLong = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateTitle = dateLong.charAt(0).toUpperCase() + dateLong.slice(1);

  const onQuest = (id: string) => {
    const r = completeQuest(id);
    if (r) showReward(r);
  };

  if (!plan) return null;

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      {/* En-tête */}
      <View style={st.header}>
        <AppIcon size={52} />
        <View style={{ flex: 1 }}>
          <Txt v="h2" numberOfLines={1}>Salut, {profile.prenom || 'toi'}</Txt>
          <Text style={st.sub} numberOfLines={1}>
            <Text style={st.subXp}>{xp}/{need} XP</Text> · Niv. {level}
          </Text>
        </View>
        <RoundButton icon="spark" label="Demander au coach" onPress={() => router.push('/coach')} size={52} />
        <Pressable accessibilityRole="button" accessibilityLabel="Profil" onPress={() => router.navigate('/(tabs)/profil')}>
          <AvatarView config={avatar.config} size={52} ring={{ color: colors.white, width: 2 }} />
          {streak > 0 ? (
            <View style={st.streakDot} accessibilityLabel={`Série de ${streak} jours`}>
              <Glyph name="flame" size={11} color="#FF7A45" />
              <Text style={st.streakText}>{streak}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {/* Semaine : jours actifs en violet, sortie prévue en orange, aujourd'hui en noir. */}
      <View style={st.week}>
        {week.map((d) => {
          const active = (history[d.day] ?? 0) > 0;
          const outing = !d.isToday && irlPlans.some((pl) => pl.day === d.day);
          return (
            <View key={d.day} style={st.weekCol}>
              <Text style={st.weekLabel}>{d.label}</Text>
              {d.isToday ? (
                <View style={[st.dayCircle, { backgroundColor: colors.dark }]} accessibilityLabel={`Aujourd'hui, ${d.date}`}>
                  <Text style={[st.dayNum, { color: colors.white, fontFamily: fonts.semibold }]}>{d.date}</Text>
                </View>
              ) : outing ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${d.label} ${d.date} : une sortie prévue`}
                  onPress={() => router.navigate('/(tabs)/sorties')}
                  style={[st.dayCircle, { backgroundColor: '#FF5A3C' }]}
                >
                  <Glyph name="steps" size={22} color={colors.white} />
                </Pressable>
              ) : (
                <View style={[st.dayCircle, active && !d.isFuture && st.dayActive]} accessibilityLabel={`${d.label} ${d.date}${active ? ', journée active' : ''}`}>
                  <Text style={st.dayNum}>{d.date}</Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {/* Feuille du jour */}
      <View style={st.sheet}>
        <View style={st.handle} />
        <ScrollView contentContainerStyle={st.body} showsVerticalScrollIndicator={false}>
          <View style={{ alignItems: 'center' }}>
            <Txt v="h2" style={{ fontSize: 23 }} accessibilityRole="header">{dateTitle}</Txt>
            <Meta
              style={{ marginTop: 2 }}
              items={[`${doneCount} sur ${quests.length} quête${quests.length > 1 ? 's' : ''}`, <Xp key="xp" xp={history[today] ?? 0} />]}
            />
          </View>

          <ScrollView horizontal style={{ flexGrow: 0, marginHorizontal: -space.xl }} showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
            {FILTERS.map((f) => {
              const count = f === 'tout' ? quests.length : quests.filter((q) => q.domain === f).length;
              if (f !== 'tout' && !count) return null;
              return (
                <Chip
                  key={f}
                  bordered
                  on={f === filter}
                  label={f === 'tout' ? 'Tout' : domains[f].label}
                  count={count}
                  icon={f === 'tout' ? undefined : DOMAIN_ICON[f]}
                  iconColor={f === 'tout' ? undefined : domains[f].color}
                  onPress={() => setFilter(f)}
                />
              );
            })}
          </ScrollView>

          <View style={{ gap: 18, marginTop: space.xl }}>
            {shown.length ? (
              shown.map((q, i) => (
                <Appear key={q.id} index={i}>
                  <QuestRow q={q} done={done.includes(q.id)} category={irlCategory(q.id)} onDone={() => onQuest(q.id)} />
                </Appear>
              ))
            ) : (
              <Card style={st.sandCard}>
                <Txt v="h3">Rien dans ce domaine aujourd’hui</Txt>
                <Txt v="small" style={{ marginTop: 4 }}>Ajoute un objectif dans Profil pour recevoir des quêtes ici.</Txt>
              </Card>
            )}
          </View>

          {/* Coach */}
          <PressableScale accessibilityRole="button" onPress={() => router.push('/coach')} style={[st.sandCard, st.coach]}>
            <View style={st.coachAv}><Glyph name="spark" size={16} color={colors.white} /></View>
            <View style={{ flex: 1 }}>
              <Txt v="caption" style={{ fontFamily: fonts.semibold }}>Ton coach</Txt>
              <Txt v="body" style={{ fontSize: 15, lineHeight: 22 }}>{coach}</Txt>
              <Txt v="caption" style={{ color: colors.brand, marginTop: 6 }}>Demande au coach…</Txt>
            </View>
          </PressableScale>

          {/* Tant que l'avatar est celui tiré du prénom, on propose de le personnaliser. */}
          {avatar.custom ? null : (
            <PressableScale accessibilityRole="button" onPress={() => router.push('/avatar')} style={[st.sandCard, st.avatarCard]}>
              <AvatarView config={avatar.config} size={56} />
              <View style={{ flex: 1 }}>
                <Txt v="h3">Crée ton avatar</Txt>
                <Txt v="small">Coiffure, tenue, lunettes… Des objets se débloquent à chaque niveau.</Txt>
              </View>
              <Glyph name="next" size={22} color={colors.brand} />
            </PressableScale>
          )}

          {/* Niveau */}
          <Card style={[st.sandCard, st.level]}>
            <Ring value={xp / need} size={84} stroke={8}>
              <Txt v="h2" style={{ lineHeight: 28 }}>{level}</Txt>
            </Ring>
            <View style={{ flex: 1 }}>
              <Txt v="caption">Niveau {level}</Txt>
              <Txt v="h3">{stageName(level)}</Txt>
              <Txt v="label" style={{ color: colors.brand, fontFamily: fonts.semibold }}>{xp} / {need} XP</Txt>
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
            <Card style={st.sandCard}>
              <View style={st.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Txt v="caption">{gym.imported ? 'Séance du jour' : training.split.name} · {profile.salle.nom || 'Salle'}</Txt>
                  <Txt v="h3">{gym.s.name}</Txt>
                </View>
                {gym.at !== null ? <View style={st.timePill}><Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>{fmtTime(gym.at)}</Txt></View> : null}
              </View>
              {gym.s.exercises.slice(0, 6).map((e) => (
                <View key={e.name} style={st.exRow}>
                  <Txt v="body" style={{ flex: 1, fontSize: 15 }}>{e.name}</Txt>
                  <Txt v="label" style={{ fontFamily: fonts.semibold }}>{e.sets ? `${e.sets} × ${e.reps ?? '?'}` : e.reps ?? ''}</Txt>
                </View>
              ))}
              {gym.imported ? null : (
                <Pressable accessibilityRole="button" onPress={() => router.push('/programme')} style={st.programLink}>
                  <Glyph name="calendar" size={16} color={colors.brand} />
                  <Txt v="label" style={{ color: colors.brand, fontFamily: fonts.semibold }}>Mon programme et mes splits</Txt>
                </Pressable>
              )}
              <PressableScale accessibilityRole="button" onPress={() => router.push('/seance')} style={st.startBtn}>
                <Glyph name="play" size={18} color={colors.white} />
                <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>{done.includes('gym') ? 'Refaire la séance' : 'Commencer la séance'}</Txt>
              </PressableScale>
            </Card>
          ) : null}

          {/* Calories */}
          <Card style={st.sandCard}>
            <View style={st.rowBetween}>
              <View>
                <Txt v="caption">Calories · objectif {fmtNumber(plan.kcal)} kcal</Txt>
                <Txt v="display">{fmtNumber(Math.max(0, kcalLeft))}</Txt>
                <Txt v="small">kcal restantes</Txt>
              </View>
              <RoundButton icon="plus" label="Ajouter un repas" onPress={() => router.push('/add-meal')} dark size={56} />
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
            {!premium ? (
              <Pressable onPress={() => router.push('/paywall')} style={st.premiumHint}>
                <Glyph name="lock" size={16} color={colors.brand} />
                <Txt v="caption" style={{ color: colors.brand, flex: 1 }}>Scan photo et saisie vocale avec Premium</Txt>
              </Pressable>
            ) : null}
          </Card>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

/** Ligne d'une quête : vignette, titre, XP et domaine. On touche pour le détail, le rond de droite valide. */
function QuestRow({ q, done, category, onDone }: { q: Quest; done: boolean; category: EventCategory; onDone: () => void }) {
  const d = domains[q.domain];
  const ill = ILLUS_FOR[q.id];
  const irl = q.id.startsWith('irl-');
  const thumb = irl ? (
    <Poster title={q.title} category={category} size={84} radius={20} />
  ) : ill ? (
    <IllusBackdrop id={ill} style={st.thumb}>
      <View style={st.thumbIllus}>
        <Illustration id={ill} height={78 * ILLUS_SCALE[ill]} playing={false} />
      </View>
    </IllusBackdrop>
  ) : (
    <Scene kind={sceneForQuest(q)} style={st.thumb} />
  );
  return (
    <View style={[st.qRow, done && { opacity: 0.55 }]}>
      <PressableScale
        scaleTo={0.98}
        haptic={false}
        accessibilityRole="button"
        accessibilityLabel={`Détail de ${q.title}`}
        onPress={() => router.push({ pathname: '/quest/[id]', params: { id: q.id } })}
        style={st.qMain}
      >
        {thumb}
        <View style={{ flex: 1 }}>
          <Txt v="h3" style={{ fontFamily: fonts.medium, fontSize: 17, textDecorationLine: done ? 'line-through' : 'none' }} numberOfLines={2}>{q.title}</Txt>
          <Meta style={{ marginTop: 2 }} items={[<Xp key="xp" xp={q.xp} />, d.label]} />
          <Txt v="small" numberOfLines={1} style={{ marginTop: 2 }}>{q.detail}</Txt>
        </View>
      </PressableScale>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={done ? `${q.title} : faite` : `Valider ${q.title}`}
        disabled={done}
        onPress={() => {
          tap();
          success();
          onDone();
        }}
        hitSlop={6}
        style={[st.check, done && st.checkOn]}
      >
        {done ? <Glyph name="check" size={20} color={colors.white} strokeWidth={2.6} /> : null}
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.xl, paddingTop: space.md },
  sub: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
  subXp: { fontFamily: fonts.semibold, color: colors.brand },
  streakDot: { position: 'absolute', bottom: -4, right: -6, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: colors.dark, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1, borderWidth: 2, borderColor: colors.bg },
  streakText: { color: colors.white, fontSize: 11, lineHeight: 14, fontFamily: fonts.semibold },
  week: { flexDirection: 'row', paddingHorizontal: 10, paddingTop: space.xl, paddingBottom: space.xl },
  weekCol: { flex: 1, alignItems: 'center', gap: 6 },
  weekLabel: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  dayCircle: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  dayActive: { borderWidth: 2, borderColor: colors.brand },
  dayNum: { fontFamily: fonts.medium, fontSize: 19, color: colors.ink },
  sheet: { flex: 1, backgroundColor: colors.surface, borderTopLeftRadius: 40, borderTopRightRadius: 40, overflow: 'hidden' },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#DEDAD4', marginTop: 10 },
  body: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: 48 },
  chips: { gap: 8, paddingHorizontal: space.xl, paddingTop: space.lg },
  qRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: 84, height: 84, borderRadius: 20 },
  thumbIllus: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  check: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  sandCard: { backgroundColor: colors.bg, marginTop: space.md },
  coach: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: space.xxl, borderRadius: radius.xl, padding: space.lg },
  coachAv: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  avatarCard: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: radius.xl, padding: 14 },
  level: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 6 },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  timePill: { backgroundColor: colors.dark, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.line, marginTop: 4 },
  macros: { flexDirection: 'row', gap: 14, marginTop: space.lg },
  programLink: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: space.md, minHeight: 32 },
  startBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.dark, borderRadius: 999, minHeight: 52, marginTop: space.md },
  premiumHint: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.line },
});
