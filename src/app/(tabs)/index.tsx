import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarView, useMyAvatar } from '@/components/avatar';
import { BadgeGlyph, Glyph, Ring, type GlyphName } from '@/components/brand';
import { ILLUS_FOR, ILLUS_SCALE, Illustration } from '@/components/illustrations';
import { Appear, PressableScale, useCountUp } from '@/components/motion';
import { Poster } from '@/components/outings';
import { Chip } from '@/components/sand';
import { Avatars } from '@/components/social';
import { StageArt } from '@/components/stage';
import { TAB_BAR_SPACE } from '@/components/tabbar';
import { Card, ProgressBar, Txt } from '@/components/ui';
import { useToday } from '@/features/today/useToday';
import { useTraining } from '@/features/training/useTraining';
import { success, tap } from '@/lib/device';
import { getEvents, type EventCategory, type IrlEvent } from '@/lib/irl';
import { fmtNumber, fmtTime } from '@/lib/profile';
import { BADGES, localDay, stageName, xpNeeded } from '@/lib/progression';
import { currentWeek } from '@/lib/streaks';
import type { Quest } from '@/lib/types';
import { useApp } from '@/store/app';
import { useReward } from '@/store/reward';
import { colors, domainPastel, domains, fonts, pastel, radius, space, type DomainId } from '@/theme';

const FILTERS: (DomainId | 'tout')[] = ['tout', 'corps', 'esprit', 'liens', 'fun'];
const DOMAIN_ICON: Record<DomainId, GlyphName> = { corps: 'dumbbell', esprit: 'book', liens: 'heart', fun: 'spark' };
/** Défi du jour : valider ce nombre de quêtes (ou toutes, s'il y en a moins). */
const CHALLENGE = 3;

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

  // Deux colonnes façon « bento » : chaque carte va dans la colonne la moins haute.
  const columns = useMemo(() => {
    const cols: { q: Quest; tall: boolean }[][] = [[], []];
    const h = [0, 0];
    shown.forEach((q, i) => {
      const tall = i === 0 || !!ILLUS_FOR[q.id] || q.id.startsWith('irl-');
      const c = h[0] <= h[1] ? 0 : 1;
      cols[c].push({ q, tall });
      h[c] += tall ? 260 : 180;
    });
    return cols;
  }, [shown]);

  const irlCategory = (questId: string): EventCategory => {
    const pl = irlPlans.find((x) => `irl-${x.id}` === questId);
    return events.find((e) => e.id === pl?.eventId)?.category ?? 'soiree';
  };

  const today = localDay();
  const week = currentWeek();
  const doneCount = quests.filter((q) => done.includes(q.id)).length;
  const target = Math.min(CHALLENGE, quests.length);
  const won = target > 0 && doneCount >= target;
  const friends = Array.from(new Set(irlPlans.filter((pl) => pl.day >= today).flatMap((pl) => pl.friends)));
  const eaten = meals.reduce((a, m) => a + m.kcal, 0);
  const macros = meals.reduce((a, m) => ({ p: a.p + m.proteinesG, g: a.g + m.glucidesG, l: a.l + m.lipidesG }), { p: 0, g: 0, l: 0 });
  const need = xpNeeded(level);
  const kcalLeft = useCountUp(Math.max(0, plan ? plan.kcal - eaten : 0));
  const dateShort = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

  const onQuest = (id: string) => {
    const r = completeQuest(id);
    if (r) showReward(r);
  };

  if (!plan) return null;

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView contentContainerStyle={st.body} showsVerticalScrollIndicator={false}>
        {/* En-tête : avatar, bonjour et date, coach */}
        <View style={st.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Profil" onPress={() => router.navigate('/(tabs)/profil')}>
            <AvatarView config={avatar.config} size={54} ring={{ color: colors.white, width: 2 }} />
            {streak > 0 ? (
              <View style={st.streakDot} accessibilityLabel={`Série de ${streak} jours`}>
                <Glyph name="flame" size={11} color="#FF7A45" />
                <Text style={st.streakText}>{streak}</Text>
              </View>
            ) : null}
          </Pressable>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Txt v="h3" style={{ fontSize: 18 }} numberOfLines={1}>Salut, {profile.prenom || 'toi'}</Txt>
            <Txt v="small" style={{ color: colors.ink }}>Aujourd&apos;hui {dateShort}</Txt>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Demander au coach" onPress={() => { tap(); router.push('/coach'); }} style={st.coachBtn}>
            <Glyph name="spark" size={22} />
          </Pressable>
        </View>

        {/* Défi du jour */}
        <PressableScale scaleTo={0.98} accessibilityRole="button" accessibilityLabel={`Défi du jour : ${doneCount} sur ${target} quêtes`} onPress={() => router.navigate('/(tabs)/progres')} style={st.challenge}>
          <View style={st.challengeArt} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={st.challengeHalo} />
            <StageArt level={level} size={140} />
          </View>
          <View style={{ maxWidth: '62%' }}>
            <Text style={st.challengeTitle}>{won ? 'Défi\nréussi !' : 'Défi\ndu jour'}</Text>
            <Txt v="small" style={{ color: colors.ink, marginTop: 6 }}>
              {won ? `${doneCount} quêtes validées. Ta série avance.` : `Valide ${target} quête${target > 1 ? 's' : ''} avant ce soir`}
            </Txt>
            <View style={st.challengeRow}>
              <View style={st.segments}>
                {Array.from({ length: target }, (_, k) => (
                  <View key={k} style={[st.segment, k < doneCount && { backgroundColor: colors.ink }]} />
                ))}
              </View>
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
                accessibilityLabel={`${d.label} ${d.date}${active ? ', journée active' : ''}${outing ? ', une sortie prévue' : ''}`}
                accessibilityState={{ selected: on }}
                onPress={() => outing && router.navigate('/(tabs)/sorties')}
                style={[st.day, on && st.dayOn]}
              >
                <View style={[st.dayDot, { backgroundColor: outing ? '#FF7A45' : active ? (on ? colors.white : colors.ink) : 'transparent' }]} />
                <Text style={[st.dayLabel, on && { color: colors.white }]}>{d.label}</Text>
                <Text style={[st.dayNum, on && { color: colors.white }]}>{d.date}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Ton plan */}
        <View style={st.planHead}>
          <Txt v="title" style={{ fontSize: 26, lineHeight: 32 }} accessibilityRole="header">Ton plan</Txt>
          <Txt v="small">{doneCount}/{quests.length} faites</Txt>
        </View>
        <ScrollView horizontal style={{ flexGrow: 0, marginHorizontal: -space.xl }} showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
          {FILTERS.map((f) => {
            const count = f === 'tout' ? quests.length : quests.filter((q) => q.domain === f).length;
            if (f !== 'tout' && !count) return null;
            return (
              <Chip
                key={f}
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

        {shown.length ? (
          <View style={st.bento}>
            {columns.map((col, c) => (
              <View key={c} style={st.col}>
                {col.map(({ q, tall }, i) => (
                  <Appear key={q.id} index={i * 2 + c}>
                    <QuestTile q={q} tall={tall} done={done.includes(q.id)} category={irlCategory(q.id)} onDone={() => onQuest(q.id)} />
                  </Appear>
                ))}
              </View>
            ))}
          </View>
        ) : (
          <Card style={{ marginTop: space.md }}>
            <Txt v="h3">Rien dans ce domaine aujourd’hui</Txt>
            <Txt v="small" style={{ marginTop: 4 }}>Ajoute un objectif dans Profil pour recevoir des quêtes ici.</Txt>
          </Card>
        )}

        {/* Coach */}
        <PressableScale accessibilityRole="button" onPress={() => router.push('/coach')} style={st.coach}>
          <View style={st.coachAv}><Glyph name="spark" size={16} color={colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Txt v="caption" style={{ fontFamily: fonts.semibold }}>Ton coach</Txt>
            <Txt v="body" style={{ fontSize: 15, lineHeight: 22 }}>{coach}</Txt>
            <Txt v="caption" style={{ color: colors.brand, marginTop: 6 }}>Demande au coach…</Txt>
          </View>
        </PressableScale>

        {/* Tant que l'avatar est celui tiré du prénom, on propose de le personnaliser. */}
        {avatar.custom ? null : (
          <PressableScale accessibilityRole="button" onPress={() => router.push('/avatar')} style={st.avatarCard}>
            <AvatarView config={avatar.config} size={56} />
            <View style={{ flex: 1 }}>
              <Txt v="h3">Crée ton avatar</Txt>
              <Txt v="small" style={{ color: colors.ink }}>Coiffure, tenue, lunettes… Des objets se débloquent à chaque niveau.</Txt>
            </View>
            <Glyph name="next" size={22} color={colors.ink} />
          </PressableScale>
        )}

        {/* Niveau */}
        <Card style={[st.card, st.level]}>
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
          <Card style={st.card}>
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
        <Card style={st.card}>
          <View style={st.rowBetween}>
            <View>
              <Txt v="caption">Calories · objectif {fmtNumber(plan.kcal)} kcal</Txt>
              <Txt v="display">{fmtNumber(Math.max(0, kcalLeft))}</Txt>
              <Txt v="small">kcal restantes</Txt>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Ajouter un repas" onPress={() => router.push('/add-meal')} style={st.addMeal}>
              <Glyph name="plus" size={24} color={colors.white} />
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
          {!premium ? (
            <Pressable onPress={() => router.push('/paywall')} style={st.premiumHint}>
              <Glyph name="lock" size={16} color={colors.brand} />
              <Txt v="caption" style={{ color: colors.brand, flex: 1 }}>Scan photo et saisie vocale avec Premium</Txt>
            </Pressable>
          ) : null}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Carte pastel d'une quête : domaine, titre, détail, XP. On touche pour le détail, le rond blanc valide. */
function QuestTile({ q, tall, done, category, onDone }: { q: Quest; tall: boolean; done: boolean; category: EventCategory; onDone: () => void }) {
  const ill = ILLUS_FOR[q.id];
  const irl = q.id.startsWith('irl-');
  return (
    <View style={[st.tile, { backgroundColor: domainPastel[q.domain], minHeight: tall ? 250 : 170 }, done && { opacity: 0.55 }]}>
      <PressableScale
        scaleTo={0.98}
        haptic={false}
        accessibilityRole="button"
        accessibilityLabel={`Détail de ${q.title}`}
        onPress={() => router.push({ pathname: '/quest/[id]', params: { id: q.id } })}
        style={{ flex: 1 }}
      >
        <View style={st.tag}>
          <Text style={st.tagText}>{domains[q.domain].label}</Text>
        </View>
        <Text style={[st.tileTitle, done && { textDecorationLine: 'line-through' }]} numberOfLines={3}>{q.title}</Text>
        <Text style={st.tileDetail} numberOfLines={tall ? 3 : 2}>{q.detail}</Text>
        {tall && (ill || irl) ? (
          <View style={st.tileArt} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {irl ? <Poster title={q.title} category={category} size={64} radius={18} /> : <Illustration id={ill!} height={86 * ILLUS_SCALE[ill!]} playing={false} />}
          </View>
        ) : null}
      </PressableScale>
      <View style={st.tileFoot}>
        <View style={st.xpPill}>
          <Glyph name="bolt" size={13} color={colors.brand} />
          <Text style={st.xpText}>+{q.xp} XP</Text>
        </View>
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
          <Glyph name="check" size={20} color={done ? colors.white : colors.ink} strokeWidth={2.6} />
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: TAB_BAR_SPACE },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  coachBtn: { width: 54, height: 54, borderRadius: 27, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  streakDot: { position: 'absolute', bottom: -4, right: -6, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: colors.dark, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1, borderWidth: 2, borderColor: colors.bg },
  streakText: { color: colors.white, fontSize: 11, lineHeight: 14, fontFamily: fonts.semibold },
  challenge: { marginTop: space.xl, backgroundColor: pastel.lavender, borderRadius: 32, padding: 22, minHeight: 200, overflow: 'hidden', justifyContent: 'center' },
  challengeArt: { position: 'absolute', right: -6, top: 0, bottom: 0, width: 160, alignItems: 'center', justifyContent: 'center' },
  challengeHalo: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.35)' },
  challengeTitle: { fontFamily: fonts.bold, fontSize: 32, lineHeight: 36, color: colors.ink, letterSpacing: -0.5 },
  challengeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  segments: { flexDirection: 'row', gap: 4 },
  segment: { width: 22, height: 8, borderRadius: 4, backgroundColor: 'rgba(30,31,34,0.18)' },
  more: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginLeft: -14, borderWidth: 2, borderColor: colors.white },
  moreText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.white },
  week: { flexDirection: 'row', gap: 6, marginTop: space.xl },
  day: { flex: 1, minHeight: 86, borderRadius: 999, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 8 },
  dayOn: { backgroundColor: colors.dark, borderColor: colors.dark },
  dayDot: { width: 6, height: 6, borderRadius: 3, marginBottom: 2 },
  dayLabel: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 18, color: colors.muted },
  dayNum: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 22, color: colors.ink },
  planHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: space.xxl },
  chips: { gap: 8, paddingHorizontal: space.xl, paddingTop: space.md },
  bento: { flexDirection: 'row', gap: 12, marginTop: space.lg },
  col: { flex: 1, gap: 12 },
  tile: { borderRadius: 30, padding: 16 },
  tag: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  tagText: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: colors.ink },
  tileTitle: { fontFamily: fonts.medium, fontSize: 19, lineHeight: 24, color: colors.ink, marginTop: 12, letterSpacing: -0.2 },
  tileDetail: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: 'rgba(30,31,34,0.72)', marginTop: 6 },
  tileArt: { flex: 1, minHeight: 70, alignItems: 'flex-end', justifyContent: 'flex-end', marginTop: 8 },
  tileFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  xpPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  xpText: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: colors.brand },
  check: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.dark },
  card: { marginTop: space.md },
  coach: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: space.xxl, borderRadius: radius.xl, padding: space.lg, backgroundColor: colors.surface },
  coachAv: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  avatarCard: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: radius.xl, padding: 14, marginTop: space.md, backgroundColor: pastel.pink },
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
