import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BadgeGlyph, Glyph, Ring } from '@/components/brand';
import { Aurora } from '@/components/aurora';
import { AvatarView, useMyAvatar } from '@/components/avatar';
import { Scene } from '@/components/scene';
import { Confetti, FloatingXp } from '@/components/celebrate';
import { Glass, GlassBg, glassHost } from '@/components/glass';
import { ILLUS_FOR, ILLUS_SCALE, IllusBackdrop, Illustration } from '@/components/illustrations';
import { Appear, PressableScale, useCountUp } from '@/components/motion';
import { SwipeToConfirm } from '@/components/swipe';
import { Card, ProgressBar, Txt } from '@/components/ui';
import { sceneForQuest } from '@/features/today/sceneFor';
import { useToday } from '@/features/today/useToday';
import { useTraining } from '@/features/training/useTraining';
import { success, tap } from '@/lib/device';
import { fmtNumber, fmtTime } from '@/lib/profile';
import { BADGES, stageName, xpNeeded } from '@/lib/progression';
import type { Quest } from '@/lib/types';
import { useApp } from '@/store/app';
import { useReward } from '@/store/reward';
import { colors, domains, fonts, radius, shadow, space, type DomainId } from '@/theme';

const FILTERS: (DomainId | 'tout')[] = ['tout', 'corps', 'esprit', 'liens', 'fun'];

export default function Today() {
  const { width } = useWindowDimensions();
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
  const completeQuest = useApp((s) => s.completeQuest);
  const rollDay = useApp((s) => s.rollDay);
  const outcome = useReward((s) => s.outcome);
  const showReward = useReward((s) => s.show);
  const [filter, setFilter] = useState<DomainId | 'tout'>('tout');
  const list = useRef<ScrollViewInstance>(null);
  // Pendant qu'on fait glisser le curseur d'une carte, la liste ne défile pas.
  const [swiping, setSwiping] = useState(false);

  useFocusEffect(useCallback(() => rollDay(), [rollDay]));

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

  const eaten = meals.reduce((a, m) => a + m.kcal, 0);
  const macros = meals.reduce((a, m) => ({ p: a.p + m.proteinesG, g: a.g + m.glucidesG, l: a.l + m.lipidesG }), { p: 0, g: 0, l: 0 });
  const need = xpNeeded(level);
  const kcalLeft = useCountUp(Math.max(0, plan ? plan.kcal - eaten : 0));
  const cardW = Math.min(width - 64, 380);

  const onQuest = (id: string) => {
    const r = completeQuest(id);
    if (r) showReward(r);
    // La quête validée passe en fin de liste : on ramène la suivante sous le pouce.
    setTimeout(() => list.current?.scrollTo({ x: 0, animated: true }), 50);
  };
  // Après la récompense, on affiche la prochaine quête à faire (le web peut avoir défilé vers la carte validée).
  useEffect(() => {
    if (outcome) return;
    const id = setTimeout(() => list.current?.scrollTo({ x: 0, animated: true }), 350);
    return () => clearTimeout(id);
  }, [outcome]);

  if (!plan) return null;

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <Aurora />
      <ScrollView contentContainerStyle={st.body} showsVerticalScrollIndicator={false}>
        {/* En-tête */}
        <View style={st.header}>
          <View style={{ flex: 1 }}>
            <Txt v="title" numberOfLines={1}>Salut, {profile.prenom || 'toi'}</Txt>
            <Txt v="small">Bienvenue sur Liberate</Txt>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Profil" onPress={() => router.navigate('/(tabs)/profil')} style={st.avatar}>
            <AvatarView config={avatar.config} size={54} ring={{ color: colors.white, width: 2.5 }} />
            {streak > 0 ? (
              <View style={st.streakDot}>
                <Glyph name="flame" size={11} color={colors.white} />
                <Txt v="caption" style={{ color: colors.white, fontSize: 11, lineHeight: 14, fontFamily: fonts.semibold }}>{streak}</Txt>
              </View>
            ) : null}
          </Pressable>
        </View>

        {/* Barre coach, façon recherche */}
        <View style={st.searchRow}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/coach')} style={[st.search, glassHost]}>
            <GlassBg />
            <Glyph name="spark" size={18} color={colors.brand} />
            <Txt v="body" style={{ color: colors.muted, flex: 1 }} numberOfLines={1}>Demande au coach…</Txt>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Importer un programme ou un emploi du temps" onPress={() => router.push({ pathname: '/coach', params: { import: '1' } })} style={st.searchBtn}>
            <Glyph name="plus" size={22} color={colors.white} />
          </Pressable>
        </View>

        {/* Quêtes */}
        <Txt v="h2" style={st.h}>Tes quêtes du jour</Txt>
        <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
          {FILTERS.map((f) => {
            const on = f === filter;
            return (
              <Pressable key={f} onPress={() => { tap(); setFilter(f); }} style={[st.chip, glassHost, on && st.chipOn]}>
                {on ? null : <GlassBg />}
                <Txt v="label" style={[on && { color: colors.white }]}>{f === 'tout' ? 'Tout' : domains[f].label}</Txt>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          ref={list}
          horizontal
          scrollEnabled={!swiping}
          style={{ flexGrow: 0, marginHorizontal: -space.lg }}
          contentContainerStyle={{ paddingHorizontal: space.lg, gap: 12, paddingTop: space.lg, paddingBottom: 6 }}
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardW + 12}
          decelerationRate="fast"
        >
          {shown.length ? (
            shown.map((q) => <QuestCard key={q.id} q={q} done={done.includes(q.id)} width={cardW} onDone={() => onQuest(q.id)} onSwiping={setSwiping} />)
          ) : (
            <Card style={{ width: cardW }}>
              <Txt v="h3">Rien dans ce domaine aujourd’hui</Txt>
              <Txt v="small" style={{ marginTop: 4 }}>Ajoute un objectif dans Profil pour recevoir des quêtes ici.</Txt>
            </Card>
          )}
        </ScrollView>

        {/* Tant que l'avatar est celui tiré du prénom, on propose de le personnaliser. */}
        {avatar.custom ? null : (
          <Appear index={1}>
            <PressableScale accessibilityRole="button" onPress={() => router.push('/avatar')}>
              <Card style={st.avatarCard}>
                <AvatarView config={avatar.config} size={64} />
                <View style={{ flex: 1 }}>
                  <Txt v="h3">Crée ton avatar</Txt>
                  <Txt v="small">Coiffure, tenue, lunettes… Des objets se débloquent à chaque niveau.</Txt>
                </View>
                <Glyph name="next" size={22} color={colors.brand} />
              </Card>
            </PressableScale>
          </Appear>
        )}

        {/* Coach */}
        <Appear index={2}>
        <Card style={st.coach}>
          <View style={st.coachAv}><Glyph name="spark" size={16} color={colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Txt v="caption" style={{ fontFamily: fonts.semibold }}>Ton coach</Txt>
            <Txt v="body" style={{ fontSize: 15, lineHeight: 22 }}>{coach}</Txt>
          </View>
        </Card>
        </Appear>

        {/* Niveau */}
        <Appear index={3}>
        <Card style={st.level}>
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
        </Appear>

        {/* Séance du jour */}
        {gym && gym.s.exercises.length > 0 ? (
          <Appear index={4}>
          <Card style={{ marginTop: space.md }}>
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
          </Appear>
        ) : null}

        {/* Calories */}
        <Card style={{ marginTop: space.md }}>
          <View style={st.rowBetween}>
            <View>
              <Txt v="caption">Calories · objectif {fmtNumber(plan.kcal)} kcal</Txt>
              <Txt v="display">{fmtNumber(Math.max(0, kcalLeft))}</Txt>
              <Txt v="small">kcal restantes</Txt>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Ajouter un repas" onPress={() => router.push('/add-meal')} style={st.roundDark}>
              <Glyph name="plus" size={22} color={colors.white} />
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

/** Grande carte illustrée d'une quête : on la touche pour le détail, on glisse pour valider. */
function QuestCard({ q, done, width, onDone, onSwiping }: { q: Quest; done: boolean; width: number; onDone: () => void; onSwiping: (a: boolean) => void }) {
  const d = domains[q.domain];
  const [burst, setBurst] = useState(0);
  const confirm = () => {
    setBurst((b) => b + 1);
    success();
    setTimeout(onDone, 650);
  };
  const ill = ILLUS_FOR[q.id];
  const open = () => router.push({ pathname: '/quest/[id]', params: { id: q.id } });
  const top = (
    <View style={st.qTop}>
      <Glass clear style={st.domainTag}>
        <View style={[st.dot, { backgroundColor: d.color }]} />
        <Txt v="caption" style={{ color: colors.ink, fontFamily: fonts.semibold }}>{d.label}</Txt>
      </Glass>
      <Glass tone="dark" clear={!ill} style={st.xpBubble}>
        <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>+{q.xp} XP</Txt>
      </Glass>
    </View>
  );
  const bottom = (
    <>
      <View style={{ margin: 14, marginTop: 16 }}>
        <SwipeToConfirm label="Glisse quand c'est fait" doneLabel="Quête validée" done={done} onConfirm={confirm} onActiveChange={onSwiping} tint={ill ? colors.dark : undefined} />
      </View>
      <Confetti burst={burst} palette={[d.color, colors.brand, colors.brandLight, '#FFFFFF', '#F2B544']} originY={0.55} />
      <FloatingXp burst={burst} xp={q.xp} />
    </>
  );

  // Quêtes illustrées (salle, repas, sommeil) : fond pastel et dessin au trait, texte sombre.
  if (ill) {
    return (
      <IllusBackdrop id={ill} style={[st.qCard, { width }]}>
        <PressableScale scaleTo={0.985} haptic={false} accessibilityRole="button" accessibilityLabel={`Détail de ${q.title}`} onPress={open} style={{ flex: 1 }}>
          {top}
          <View style={st.illus}>
            <Illustration id={ill} height={156 * ILLUS_SCALE[ill]} playing={!done} />
          </View>
          <View style={{ paddingHorizontal: 20 }}>
            <Txt v="small" numberOfLines={1}>{q.detail}</Txt>
            <Txt v="title" style={{ marginTop: 2 }} numberOfLines={2}>{q.title}</Txt>
          </View>
        </PressableScale>
        {bottom}
      </IllusBackdrop>
    );
  }

  return (
    <Scene kind={sceneForQuest(q)} shade style={[st.qCard, { width }]}>
      {/* Le haut de la carte ouvre le détail ; le curseur du bas valide (zones séparées pour éviter les fausses manips). */}
      <PressableScale scaleTo={0.985} haptic={false} accessibilityRole="button" accessibilityLabel={`Détail de ${q.title}`} onPress={open} style={{ flex: 1 }}>
        {top}
        <View style={{ flex: 1 }} />
        <View style={{ paddingHorizontal: 20 }}>
          <Txt v="small" style={{ color: 'rgba(255,255,255,0.85)' }} numberOfLines={1}>{q.detail}</Txt>
          <Txt v="title" style={{ color: colors.white, marginTop: 2 }} numberOfLines={2}>{q.title}</Txt>
        </View>
      </PressableScale>
      {bottom}
    </Scene>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: space.lg, paddingBottom: 130 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: space.md },
  avatar: { width: 54, height: 54, borderRadius: 27, ...shadow },
  avatarCard: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: space.md, padding: 14 },
  streakDot: { position: 'absolute', bottom: -4, right: -6, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: colors.dark, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 2, borderColor: colors.bg },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: space.xl },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 20, minHeight: 60, ...shadow },
  searchBtn: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  h: { marginTop: space.xxl },
  chips: { gap: 8, paddingTop: space.md },
  chip: { backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 20, minHeight: 46, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.dark },
  qCard: { height: 420, borderRadius: 32, ...shadow },
  illus: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: -8 },
  qTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  domainTag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  xpBubble: { paddingHorizontal: 12, paddingVertical: 6 },
  qPill: { flexDirection: 'row', alignItems: 'center', margin: 14, marginTop: 16, backgroundColor: 'rgba(30,31,34,0.78)', borderRadius: 999, paddingLeft: 20, padding: 6, minHeight: 64 },
  qArrow: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  coach: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: space.xl },
  coachAv: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  level: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: space.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 6 },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  timePill: { backgroundColor: colors.dark, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.line, marginTop: 4 },
  roundDark: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  macros: { flexDirection: 'row', gap: 14, marginTop: space.lg },
  programLink: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: space.md, minHeight: 32 },
  startBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.dark, borderRadius: 999, minHeight: 52, marginTop: space.md },
  premiumHint: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.line },
});
