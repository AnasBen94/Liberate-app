import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';

import { Glyph, type GlyphName } from '@/components/brand';
import { ILLUS_SCALE, IllusBackdrop, Illustration, type IllusId } from '@/components/illustrations';
import { PressableScale } from '@/components/motion';
import { Scene } from '@/components/scene';
import { Card, Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { success, tap } from '@/lib/device';
import { HEALTH_NAME, openHealthApp, readLastNight, readStepsToday } from '@/lib/integrations/health';
import { fmtHours, fmtNumber, fmtTime } from '@/lib/profile';
import { MOODS, sleepHours, type TrackerDef } from '@/lib/trackers';
import { useApp } from '@/store/app';
import { colors, domains, fonts, isDark, radius, space } from '@/theme';
import { tr, locale } from '@/i18n/tr';

const WEEKDAY = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

export const ICON_FOR: Record<string, GlyphName> = {
  calories: 'flame',
  eau: 'droplet',
  sommeil: 'moon',
  salle: 'dumbbell',
  apprendre: 'book',
  humeur: 'smile',
  famille: 'users',
  amis: 'users',
  couple: 'heart',
  sorties: 'pin',
  ecran: 'phone',
  pas: 'steps',
};
export const iconFor = (d: TrackerDef): GlyphName => ICON_FOR[d.id] ?? 'target';

/** Valeur affichée avec son unité (les heures de sommeil en « 7 h 30 »). */
export const fmtValue = (d: TrackerDef, v: number) => (d.unit === 'h' ? fmtHours(v) : `${fmtNumber(Math.round(v * 10) / 10)}${d.unit ? ' ' + tr(d.unit) : ''}`);

/* -------------------------------------------------------------------- historique */

/** Sept barres (du plus ancien à aujourd'hui), avec la ligne d'objectif pour un suivi quotidien. */
export function WeekBars({ days, color, target, fmt }: { days: { day: string; value: number }[]; color: string; target?: number; fmt?: (v: number) => string }) {
  const H = 96;
  const max = Math.max(target ?? 0, ...days.map((d) => d.value), 1);
  return (
    <View>
      <View style={{ height: H, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        {target ? <View pointerEvents="none" style={[st.targetLine, { bottom: (target / max) * H }]} /> : null}
        {days.map((d, i) => {
          const h = Math.max(4, (d.value / max) * H);
          const today = i === days.length - 1;
          return (
            <Animated.View
              key={d.day}
              entering={FadeInDown.delay(i * 50).duration(380).reduceMotion(ReduceMotion.System)}
              accessibilityLabel={`${d.day} : ${fmt ? fmt(d.value) : d.value}`}
              style={{ width: 30, height: h, borderRadius: 10, backgroundColor: d.value ? color : colors.line, opacity: today || !d.value ? 1 : 0.55 }}
            />
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        {days.map((d, i) => (
          <Txt key={d.day} v="caption" style={{ width: 30, textAlign: 'center', fontFamily: i === days.length - 1 ? fonts.semibold : fonts.regular, color: colors.ink }}>
            {WEEKDAY[new Date(d.day + 'T12:00:00').getDay()]}
          </Txt>
        ))}
      </View>
    </View>
  );
}

export function HistoryCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card style={{ marginTop: space.md }}>
      <Txt v="h3" style={{ marginBottom: space.lg }}>{title}</Txt>
      {children}
    </Card>
  );
}

/* -------------------------------------------------------------------- compteur */

export function CounterPanel({ def }: { def: TrackerDef }) {
  const addTrack = useApp((s) => s.addTrack);
  const today = useApp((s) => s.tracks[def.id]?.[s.day] ?? 0);
  const steps = def.steps ?? [1];
  const c = domains[def.domain].color;
  return (
    <View style={st.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('Retirer {0} {1}', steps[0], tr(def.unit))}
        disabled={today <= 0}
        onPress={() => {
          tap();
          addTrack(def.id, -steps[0]);
        }}
        style={[st.minus, today <= 0 && { opacity: 0.4 }]}
      >
        <Glyph name="minus" size={20} />
      </Pressable>
      {steps.map((n) => (
        <PressableScale
          key={n}
          accessibilityRole="button"
          accessibilityLabel={tr('Ajouter {0} {1}', n, tr(def.unit))}
          onPress={() => {
            success();
            addTrack(def.id, n);
          }}
          style={[st.add, { backgroundColor: c }]}
        >
          <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>+{fmtNumber(n)}{def.unit.length <= 3 ? ' ' + tr(def.unit) : ''}</Txt>
        </PressableScale>
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------- sommeil */

export function SleepPanel({ def }: { def: TrackerDef }) {
  const plan = useApp((s) => s.plan);
  const profile = useApp((s) => s.profile);
  const entry = useApp((s) => s.sleepLog[s.day]);
  const logSleep = useApp((s) => s.logSleep);
  const healthSleep = useApp((s) => s.integrations.healthSleep);
  const [coucher, setCoucher] = useState(entry?.coucher ?? plan?.coucher ?? 23 * 60);
  const [lever, setLever] = useState(entry?.lever ?? profile.sommeil.lever ?? 7 * 60);
  const [imported, setImported] = useState(false);
  const hours = sleepHours({ coucher, lever });

  // Santé / Health Connect relié : la nuit est pré-remplie, la personne vérifie et enregistre.
  const hasEntry = !!entry;
  useEffect(() => {
    if (!healthSleep || hasEntry) return;
    let alive = true;
    void readLastNight().then((n) => {
      if (!alive || !n) return;
      setCoucher(n.coucher);
      setLever(n.lever);
      setImported(true);
      track('health_imported', { kind: 'sommeil' });
    });
    return () => {
      alive = false;
    };
  }, [healthSleep, hasEntry]);
  const shift = (set: (f: (v: number) => number) => void, d: number) => {
    tap();
    set((v) => (v + d + 1440) % 1440);
  };
  return (
    <Card style={{ marginTop: space.md }}>
      <Txt v="h3">{entry ? tr('Ta nuit est notée') : tr('Ta nuit dernière')}</Txt>
      <Txt v="small" style={{ marginTop: 2 }}>{tr('Ajuste par quarts d’heure. Objectif {0}, coucher vers {1}.', fmtHours(def.target), fmtTime(plan?.coucher ?? 23 * 60))}</Txt>
      {imported && !entry ? (
        <View style={st.synced}>
          <Glyph name="activity" size={14} color={colors.accent} />
          <Txt v="caption" style={{ color: colors.accent, fontFamily: fonts.semibold }}>{tr('Importé depuis {0} · vérifie puis enregistre', HEALTH_NAME)}</Txt>
        </View>
      ) : !healthSleep && !entry ? (
        <Pressable accessibilityRole="button" onPress={() => router.push('/connexions')} style={st.synced}>
          <Glyph name="link" size={14} color={colors.accent} />
          <Txt v="caption" style={{ color: colors.accent, fontFamily: fonts.semibold }}>{tr('Remplir tout seul avec {0}', HEALTH_NAME)}</Txt>
        </Pressable>
      ) : null}
      {(
        [
          ['Coucher', coucher, setCoucher, 'moon'],
          ['Lever', lever, setLever, 'spark'],
        ] as const
      ).map(([label, v, set, icon]) => (
        <View key={label} style={st.timeRow}>
          <View style={st.timeIcon}>
            <Glyph name={icon} size={18} color={colors.accent} />
          </View>
          <Txt v="label" style={{ flex: 1, fontFamily: fonts.semibold }}>{label}</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('{0} 15 minutes plus tôt', label)} onPress={() => shift(set, -15)} style={st.small}>
            <Glyph name="minus" size={18} />
          </Pressable>
          <Txt v="h2" style={{ width: 86, textAlign: 'center' }}>{fmtTime(v)}</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('{0} 15 minutes plus tard', label)} onPress={() => shift(set, 15)} style={[st.small, { backgroundColor: colors.dark }]}>
            <Glyph name="plus" size={18} color={colors.white} />
          </Pressable>
        </View>
      ))}
      <PressableScale
        accessibilityRole="button"
        onPress={() => {
          success();
          logSleep({ coucher, lever });
        }}
        style={[st.cta, { marginTop: space.lg }]}
      >
        <Txt v="label" style={{ color: colors.white, fontFamily: fonts.semibold }}>{entry ? tr('Mettre à jour · {0}', fmtHours(hours)) : tr('Enregistrer ma nuit · {0}', fmtHours(hours))}</Txt>
      </PressableScale>
    </Card>
  );
}

/* -------------------------------------------------------------------- pas (Santé) */

/** Pas du jour, lus dans Santé / Health Connect à chaque ouverture. Pas de saisie à la main. */
export function StepsPanel({ def }: { def: TrackerDef }) {
  const setTrack = useApp((s) => s.setTrack);
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [at, setAt] = useState<Date | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    void readStepsToday().then((n) => {
      if (!alive) return;
      if (n === null) {
        setState('error');
        return;
      }
      setTrack(def.id, n);
      setAt(new Date());
      setState('ok');
    });
    return () => {
      alive = false;
    };
  }, [def.id, setTrack, tick]);

  const refresh = () => {
    tap();
    setState('loading');
    setTick((t) => t + 1);
  };

  return (
    <Card style={{ marginTop: space.md }}>
      <View style={st.stepsHead}>
        <View style={st.timeIcon}>
          <Glyph name="activity" size={18} color={colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt v="label" style={{ fontFamily: fonts.semibold }}>
            {state === 'error' ? tr('Impossible de lire tes pas') : tr('Synchronisé avec {0}', HEALTH_NAME)}
          </Txt>
          <Txt v="small">
            {state === 'loading' ? tr('Lecture en cours…') : state === 'error' ? tr('Vérifie que Liberate a accès à tes pas dans {0}.', HEALTH_NAME) : tr('Mis à jour à {0}', fmtTime(at!.getHours() * 60 + at!.getMinutes()))}
          </Txt>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Relire mes pas')} onPress={refresh} disabled={state === 'loading'} style={[st.small, state === 'loading' && { opacity: 0.4 }]}>
          <Glyph name="refresh" size={18} />
        </Pressable>
      </View>
      {state === 'error' ? (
        <Pressable accessibilityRole="button" onPress={openHealthApp} style={st.stepsLink}>
          <Txt v="label" style={{ color: colors.accent, fontFamily: fonts.semibold }}>{tr('Ouvrir {0}', HEALTH_NAME)}</Txt>
        </Pressable>
      ) : null}
    </Card>
  );
}

/* -------------------------------------------------------------------- humeur */

export function MoodPanel({ def }: { def: TrackerDef }) {
  const mood = useApp((s) => s.tracks[def.id]?.[s.day] ?? 0);
  const setTrack = useApp((s) => s.setTrack);
  return (
    <Card style={{ marginTop: space.md }}>
      <Txt v="h3">{tr('Comment tu te sens ?')}</Txt>
      <Txt v="small" style={{ marginTop: 2 }}>{tr('Juste pour toi : ça reste sur ton téléphone.')}</Txt>
      <View style={st.moods}>
        {MOODS.map((m) => {
          const on = mood === m.value;
          return (
            <PressableScale
              key={m.value}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={m.label}
              onPress={() => {
                success();
                setTrack(def.id, m.value);
              }}
              style={[st.mood, on && { backgroundColor: m.color, borderColor: m.color }]}
            >
              <Face level={m.value} color={on ? colors.white : m.color} />
              <Txt v="caption" style={{ color: on ? colors.white : colors.ink, fontFamily: fonts.semibold, fontSize: 11 }}>{m.label}</Txt>
            </PressableScale>
          );
        })}
      </View>
    </Card>
  );
}

/** Petit visage dessiné : la bouche s'incurve selon l'humeur. */
function Face({ level, color }: { level: number; color: string }) {
  const curve = (level - 3) * 3; // -6 … +6
  return (
    <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 2.5, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 7, marginTop: -3 }}>
        <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: color }} />
        <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: color }} />
      </View>
      <View
        style={{
          width: 12,
          height: Math.max(2.5, Math.abs(curve)),
          marginTop: 3,
          borderColor: color,
          borderBottomWidth: curve >= 0 ? 2.5 : 0,
          borderTopWidth: curve < 0 ? 2.5 : 0,
          borderBottomLeftRadius: curve > 0 ? 8 : 0,
          borderBottomRightRadius: curve > 0 ? 8 : 0,
          borderTopLeftRadius: curve < 0 ? 8 : 0,
          borderTopRightRadius: curve < 0 ? 8 : 0,
        }}
      />
    </View>
  );
}

/* -------------------------------------------------------------------- salle */

export function GymPanel() {
  return (
    <>
    <PressableScale accessibilityRole="button" onPress={() => router.push('/seance')} style={st.gym}>
      <View style={st.gymIcon}>
        <Glyph name="dumbbell" size={22} color={colors.white} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt v="h3" style={{ color: colors.white }}>{tr('Séance guidée')}</Txt>
        <Txt v="small" style={{ color: 'rgba(255,255,255,0.8)' }}>{tr('Séries, charges et repos minuté')}</Txt>
      </View>
      <Glyph name="next" size={22} color={colors.white} />
    </PressableScale>
    <Pressable accessibilityRole="button" onPress={() => router.push('/programme')} style={st.programme}>
      <Glyph name="calendar" size={18} color={colors.accent} />
      <Txt v="label" style={{ flex: 1, fontFamily: fonts.semibold }}>{tr('Mon programme et mes splits')}</Txt>
      <Glyph name="next" size={18} color={colors.muted} />
    </Pressable>
    </>
  );
}

/* -------------------------------------------------------------------- calories */

export function CaloriesPanel({ goal }: { goal: number }) {
  const meals = useApp((s) => s.meals);
  const removeMeal = useApp((s) => s.removeMeal);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('Ajouter un repas')} onPress={() => router.push('/add-meal')} style={st.addBar}>
        <Glyph name="plus" size={24} color={colors.ink} />
        <Txt v="label" style={{ fontFamily: fonts.semibold }}>{tr('Ajouter un repas')}</Txt>
      </Pressable>
      {meals.length === 0 ? null : (
        [...meals].reverse().map((m, i) => (
          <Animated.View key={m.id} entering={FadeInDown.delay(Math.min(i, 8) * 60).duration(380).reduceMotion(ReduceMotion.System)}>
            <Card style={{ marginTop: space.md }}>
              <View style={st.mealTop}>
                <Scene kind="food" style={st.thumb} />
                <View style={{ flex: 1 }}>
                  <Txt v="h3" numberOfLines={1}>{m.label}</Txt>
                  <Txt v="small" style={{ color: colors.ink }}>{new Date(m.at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}</Txt>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Txt v="h2">{fmtNumber(m.kcal)} kcal</Txt>
                  <Txt v="caption" style={{ color: colors.accent }}>{tr('{0} % de l’objectif', Math.round((m.kcal / goal) * 100))}</Txt>
                </View>
              </View>
              <View style={st.macros}>
                {(
                  [
                    ['Protéines', m.proteinesG],
                    ['Glucides', m.glucidesG],
                    ['Lipides', m.lipidesG],
                  ] as const
                ).map(([l, v]) => (
                  <View key={l}>
                    <Txt v="small">{l}</Txt>
                    <Txt v="label" style={{ fontFamily: fonts.semibold }}>{Math.round(v)} g</Txt>
                  </View>
                ))}
                <View style={{ flex: 1 }} />
                <Pressable accessibilityRole="button" accessibilityLabel={tr('Supprimer {0}', m.label)} onPress={() => removeMeal(m.id)} style={st.del} hitSlop={6}>
                  <Glyph name="trash" size={18} color={colors.muted} />
                </Pressable>
              </View>
            </Card>
          </Animated.View>
        ))
      )}
    </>
  );
}

const st = StyleSheet.create({
  synced: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.brandSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, marginTop: space.sm },
  stepsHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepsLink: { marginTop: space.sm, paddingVertical: 6 },
  targetLine: { position: 'absolute', left: 0, right: 0, height: 0, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.muted },
  row: { flexDirection: 'row', gap: 10, marginTop: space.lg },
  minus: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  add: { flex: 1, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: space.lg },
  timeIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  small: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  cta: { backgroundColor: colors.dark, borderRadius: 999, minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  moods: { flexDirection: 'row', gap: 6, marginTop: space.lg },
  mood: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 18, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface },
  gym: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.dark, borderRadius: 24, padding: space.lg, marginTop: space.md },
  gymIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: isDark ? 'rgba(255,255,255,0.18)' : colors.brand, alignItems: 'center', justifyContent: 'center' },
  addBar: { marginTop: space.md, height: 60, borderRadius: radius.xl, backgroundColor: colors.panel, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  mealTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 56, height: 56, borderRadius: 28 },
  macros: { flexDirection: 'row', alignItems: 'flex-end', gap: 24, marginTop: space.lg },
  del: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  programme: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 20, padding: space.lg, marginTop: space.sm },
  tipArt: { width: 112, height: 112, borderRadius: 22, alignItems: 'center', justifyContent: 'flex-end' },
});

/* -------------------------------------------------------------------- carte illustrée */

/** Petit dessin au trait et une phrase d'encouragement, en tête des suivis illustrés. */
export function IllusTip({ id, title, text }: { id: IllusId; title: string; text: string }) {
  return (
    <Card style={{ marginTop: space.md, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12 }}>
      <IllusBackdrop id={id} style={st.tipArt}>
        <Illustration id={id} height={Math.min(104, 76 * ILLUS_SCALE[id])} />
      </IllusBackdrop>
      <View style={{ flex: 1 }}>
        <Txt v="h3">{title}</Txt>
        <Txt v="small" style={{ marginTop: 2 }}>{text}</Txt>
      </View>
    </Card>
  );
}
