import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Glyph } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { Card, Txt } from '@/components/ui';
import { useTraining } from '@/features/training/useTraining';
import { track } from '@/lib/analytics';
import { success, tap } from '@/lib/device';
import { addEvent, busyBetween, removeEvent, requestCalendar } from '@/lib/integrations/calendar';
import { fmtTime } from '@/lib/profile';
import { suggestSlots } from '@/lib/slots';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';

import { accessHint, useDeviceAccess } from './useDeviceAccess';
import { tr } from '@/i18n/tr';

const DAYS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const DAY_MS = 86_400_000;
export const fmtSlot = (t: number | Date) => {
  const d = new Date(t);
  return `${DAYS[d.getDay()]} ${d.getDate()} · ${fmtTime(d.getHours() * 60 + d.getMinutes())}`;
};

/**
 * Planifier ma semaine : Liberate lit l'agenda, propose des créneaux libres pour les séances,
 * puis les ajoute au calendrier « Liberate » avec un rappel 30 minutes avant.
 */
export function PlanWeekCard() {
  const plan = useApp((s) => s.plan);
  const profile = useApp((s) => s.profile);
  const events = useApp((s) => s.integrations.events);
  const calendarRead = useApp((s) => s.integrations.calendarRead);
  const updateIntegrations = useApp((s) => s.updateIntegrations);
  const linkEvent = useApp((s) => s.linkEvent);
  const { week, next } = useTraining();
  const { cal, refresh } = useDeviceAccess();
  const perWeek = plan?.seances ?? profile.salle.seances ?? 3;

  const [now] = useState(() => Date.now());
  const [slots, setSlots] = useState<Date[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const planned = Object.entries(events)
    .filter(([k, e]) => k.startsWith('seance-') && e.start > now)
    .map(([key, e]) => ({ key, ...e }))
    .sort((a, b) => a.start - b.start);
  const nameFor = (i: number) => week[(next + i) % Math.max(1, week.length)]?.name ?? 'Séance';

  const propose = async () => {
    tap();
    setBusy(true);
    setMsg(null);
    const start = new Date();
    const blocks = calendarRead && cal === 'granted' ? await busyBetween(start, new Date(start.getTime() + 8 * DAY_MS)) : [];
    const s = suggestSlots({ now: start, count: perWeek, busy: blocks, durationMin: 60 });
    setSlots(s);
    setBusy(false);
    if (!s.length) setMsg(tr('Aucun créneau libre sur les 7 prochains jours. Libère une soirée ou réessaie demain.'));
  };

  const replan = async () => {
    setBusy(true);
    for (const p of planned) {
      await removeEvent(p.id);
      linkEvent(p.key, null);
    }
    await propose();
  };

  const add = async () => {
    if (!slots?.length) return;
    let access = cal;
    if (access !== 'granted') {
      access = await requestCalendar();
      refresh();
    }
    if (access !== 'granted') {
      // Web ou Expo Go : la phrase sous le bouton l'explique déjà.
      if (access !== 'unavailable' && access !== 'devbuild') setMsg(accessHint(access) ?? tr('Autorise l’accès à ton agenda pour y ajouter tes séances.'));
      return;
    }
    setBusy(true);
    // Créneaux libres : on lit l'agenda la prochaine fois, puisque la personne vient de l'autoriser.
    if (!calendarRead) updateIntegrations({ calendarRead: true });
    let n = 0;
    for (const [i, d] of slots.entries()) {
      const name = nameFor(i);
      const id = await addEvent({ title: tr('Séance Liberate · {0}', name), start: d, end: new Date(d.getTime() + 60 * 60_000), notes: tr('Ouvre Liberate pour ta séance guidée : charges et repos sont prêts.'), alarmMin: 30 });
      if (id) {
        linkEvent(`seance-${d.toISOString()}`, { id, start: d.getTime() });
        n++;
      }
    }
    setBusy(false);
    setSlots(null);
    if (n) {
      success();
      track('week_planned', { sessions: n, withBusy: calendarRead });
      setMsg(tr('{0} séance{1} dans ton agenda, avec un rappel 30 minutes avant.', n, n > 1 ? 's' : ''));
    } else setMsg(tr('L’ajout n’a pas marché. Vérifie l’accès à l’agenda dans les réglages du téléphone.'));
  };

  const hint = accessHint(cal);
  const blocked = cal === 'unavailable' || cal === 'devbuild';

  return (
    <Card style={{ marginTop: space.lg }}>
      <View style={st.head}>
        <View style={st.icon}>
          <Glyph name="calendar" size={20} color={colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt v="h3">{tr('Planifier ma semaine')}</Txt>
          <Txt v="small">
            {planned.length
              ? tr('{0} séance{1} dans ton agenda', planned.length, planned.length > 1 ? 's' : '')
              : calendarRead && cal === 'granted'
                ? tr('{0} séances placées entre tes rendez-vous', perWeek)
                : tr('{0} séances réparties sur 7 jours, jamais deux jours de suite', perWeek)}
          </Txt>
        </View>
      </View>

      {planned.length && !slots ? (
        <View style={{ marginTop: space.sm }}>
          {planned.map((p) => (
            <View key={p.key} style={st.slot}>
              <Glyph name="calendarOk" size={18} color={colors.accent} />
              <Txt v="label" style={{ flex: 1, fontFamily: fonts.semibold }}>{fmtSlot(p.start)}</Txt>
            </View>
          ))}
        </View>
      ) : null}

      {slots?.length ? (
        <Animated.View entering={FadeIn.duration(240).reduceMotion(ReduceMotion.System)} style={{ marginTop: space.sm }}>
          {slots.map((d, i) => (
            <View key={d.toISOString()} style={st.slot}>
              <View style={st.dot} />
              <View style={{ flex: 1 }}>
                <Txt v="label" style={{ fontFamily: fonts.semibold }}>{fmtSlot(d)}</Txt>
                <Txt v="caption">{tr('{0} · 1 h', nameFor(i))}</Txt>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('Retirer le créneau {0}', fmtSlot(d))}
                hitSlop={10}
                onPress={() => {
                  tap();
                  setSlots(slots.filter((x) => x !== d));
                }}
              >
                <Glyph name="close" size={18} color={colors.muted} />
              </Pressable>
            </View>
          ))}
        </Animated.View>
      ) : null}

      {msg ? <Txt v="small" style={{ marginTop: space.sm, color: colors.ink }}>{msg}</Txt> : null}

      {slots?.length ? (
        <>
          <PressableScale accessibilityRole="button" accessibilityState={{ disabled: blocked || busy }} disabled={blocked || busy} onPress={add} style={[st.cta, (busy || blocked) && { opacity: 0.5 }]}>
            <Glyph name="calendarAdd" size={18} color={colors.onBrand} />
            <Txt v="label" style={{ color: colors.onBrand, fontFamily: fonts.semibold }}>{tr('Ajouter à mon agenda')}</Txt>
          </PressableScale>
          {hint ? <Txt v="caption" style={{ textAlign: 'center', marginTop: 6 }}>{hint}</Txt> : null}
          {cal === 'denied' ? (
            <Pressable accessibilityRole="button" onPress={() => Linking.openSettings()} style={st.link}>
              <Txt v="label" style={{ color: colors.accent, fontFamily: fonts.semibold }}>{tr('Ouvrir les réglages')}</Txt>
            </Pressable>
          ) : null}
        </>
      ) : (
        <PressableScale accessibilityRole="button" disabled={busy} onPress={planned.length ? replan : propose} style={[st.cta, st.ctaSoft, busy && { opacity: 0.6 }]}>
          <Glyph name={planned.length ? 'refresh' : 'search'} size={18} color={colors.onBrand} />
          <Txt v="label" style={{ color: colors.onBrand, fontFamily: fonts.semibold }}>{planned.length ? tr('Replanifier') : tr('Trouver mes créneaux')}</Txt>
        </PressableScale>
      )}
    </Card>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  slot: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, minHeight: 48 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand, marginHorizontal: 4 },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.brand, borderRadius: 999, minHeight: 50, marginTop: space.md },
  ctaSoft: { backgroundColor: colors.dark },
  link: { alignItems: 'center', paddingVertical: 10 },
});
