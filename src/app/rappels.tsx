import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AppState, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph, type GlyphName } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { Row, Section, Switch } from '@/components/settings';
import { LanguageSheet } from '@/features/welcome/kit';
import { DICTS } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { fmtDay, fmtMinute, fmtWhen } from '@/features/notifications/format';
import { QUIET_ENDS, QUIET_STARTS, momentsFor } from '@/features/notifications/options';
import { disableReminders, enableReminders, isMinor, prefsFrom, remindersBlocked, render, upcoming } from '@/features/notifications/scheduler';
import { track } from '@/lib/analytics';
import { tap } from '@/lib/device';
import { MINOR_QUIET, dayKey, effectiveQuiet, outOfQuiet, smartMinute, type NotifType } from '@/lib/notifs/engine';
import { useApp, type Settings } from '@/store/app';
import { colors, fonts, space } from '@/theme';

const REASON: Record<NotifType, 'remReasonDaily' | 'remReasonComeback' | 'remReasonSaver' | 'remReasonWeekly' | 'remReasonPause' | 'remReasonPhoto'> = {
  daily: 'remReasonDaily',
  comeback: 'remReasonComeback',
  saver: 'remReasonSaver',
  weekly: 'remReasonWeekly',
  pause: 'remReasonPause',
  photo: 'remReasonPhoto',
};

const plusDays = (n: number) => {
  const d = new Date();
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};

/**
 * Rappels : tout se règle ici, en un geste. Inspiré de Duolingo (un moment par jour, heure qui
 * s'adapte, alerte de série, arrêt après une semaine sans ouverture), avec des garde-fous :
 * plafond par jour, heures de silence, mode calme, pause, régime renforcé pour les mineurs,
 * et la liste transparente de ce qui va être envoyé.
 */
export default function Rappels() {
  const { t, lang, rtl } = useI18n();
  const st = useApp();
  const s = st.settings;
  const update = (patch: Partial<Settings>) => {
    tap();
    st.updateSettings(patch);
    for (const [key, value] of Object.entries(patch)) {
      // Réglages seulement (heures, interrupteurs) : rien de personnel.
      track('notification_settings_changed', { key, value: typeof value === 'number' || typeof value === 'boolean' ? value : String(value) });
    }
  };
  const minor = isMinor(st);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  useEffect(() => {
    const check = () => void remindersBlocked().then(setBlocked);
    check();
    const sub = AppState.addEventListener('change', (a) => a === 'active' && check());
    return () => sub.remove();
  }, []);

  const next = useMemo(() => upcoming(st, lang).slice(0, 5), [st, lang]);
  const smart = s.smartTime ? smartMinute(st.questTimes, new Date()) : null;
  const fatigue = (st.notif.ignored.daily ?? 0) + (st.notif.ignored.comeback ?? 0) >= 5;
  const paused = s.pausedUntil && s.pausedUntil >= dayKey(new Date()) ? s.pausedUntil : null;
  const temp = s.tempAt != null && s.tempUntil && s.tempUntil >= dayKey(new Date()) ? s.tempUntil : null;
  const quiet = effectiveQuiet(prefsFrom(s, minor), minor);
  // Heure réellement utilisée si « ton moment » tombe pendant le silence.
  const shifted = smart == null ? outOfQuiet(s.reminderAt, quiet) : null;

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    if (s.reminder) await disableReminders();
    else {
      const ok = await enableReminders('settings');
      if (!ok) setBlocked(await remindersBlocked());
    }
    setBusy(false);
  };

  return (
    <SafeAreaView style={[st2.safe, { direction: rtl ? 'rtl' : 'ltr' }]} edges={['top']}>
      <View style={st2.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={() => router.back()} style={[st2.round, glassHost]}>
          <GlassBg />
          <View style={rtl ? { transform: [{ scaleX: -1 }] } : null}>
            <Glyph name="back" size={22} />
          </View>
        </Pressable>
        <Text accessibilityRole="header" style={st2.title}>{t('remTitle')}</Text>
        <View style={{ width: 48 }} />
      </View>
      <ScrollView contentContainerStyle={st2.body}>
        <Text style={st2.intro}>{t('remIntro')}</Text>
        {Platform.OS === 'web' ? <Note icon="spark" text={t('remWeb')} /> : null}
        {minor ? <Note icon="lock" text={t('remMinor')} /> : null}

        <Section title={t('remTitle')}>
          <Row
            icon={s.reminder ? 'bell' : 'bellOff'}
            label={t('remOn')}
            sub={t('remOnSub', { max: minor || s.calmMode ? 1 : 2 })}
            right={<Ltr><Switch on={s.reminder} busy={busy} onPress={toggle} label={t('remOn')} /></Ltr>}
            last={!blocked}
          />
          {blocked ? (
            <View style={st2.blocked}>
              <Text style={st2.blockedText}>{t('remBlocked')}</Text>
              <Pressable accessibilityRole="button" onPress={() => void Linking.openSettings()} style={st2.linkBtn} hitSlop={6}>
                <Text style={st2.linkText}>{t('remOpenSettings')}</Text>
              </Pressable>
            </View>
          ) : null}
        </Section>

        {s.reminder ? (
          <>
            {fatigue ? <Note icon="spark" text={t('remFatigue')} /> : null}

            <Section title={t('remMoment')}>
              <View style={st2.moment}>
                <Stepper label={t('remEarlier')} icon="minus" onPress={() => update({ reminderAt: (s.reminderAt + 24 * 60 - 15) % (24 * 60) })} />
                <View style={{ alignItems: 'center', flex: 1 }}>
                  <Text style={st2.bigTime} accessibilityLiveRegion="polite">{fmtMinute(s.reminderAt, lang)}</Text>
                  <Text style={st2.small}>{t('remMomentSub')}</Text>
                  {shifted != null && shifted !== s.reminderAt ? (
                    <Text style={[st2.small, { color: colors.accent, textAlign: 'center' }]}>{t('remShifted', { time: fmtMinute(shifted, lang) })}</Text>
                  ) : null}
                </View>
                <Stepper label={t('remLater')} icon="plus" onPress={() => update({ reminderAt: (s.reminderAt + 15) % (24 * 60) })} />
              </View>
              <View style={st2.chips}>
                {momentsFor(minor).map((m) => (
                  <Chip key={m.key} on={s.reminderAt === m.at} label={`${t(m.key)} · ${fmtMinute(m.at, lang)}`} onPress={() => update({ reminderAt: m.at })} />
                ))}
              </View>
              <Row
                icon="spark"
                label={t('remSmart')}
                sub={smart != null ? t('remSmartOn', { time: fmtMinute(smart, lang) }) : t('remSmartSub')}
                right={<Ltr><Switch on={s.smartTime} onPress={() => update({ smartTime: !s.smartTime })} label={t('remSmart')} /></Ltr>}
                last
              />
            </Section>

            <Section title={t('remKinds')}>
              {!minor ? (
                <Row
                  icon="flame"
                  label={t('remSaver')}
                  sub={t('remSaverSub')}
                  right={<Ltr><Switch on={s.streakAlert && !s.calmMode} onPress={() => update({ streakAlert: !s.streakAlert, calmMode: false })} label={t('remSaver')} /></Ltr>}
                />
              ) : null}
              {!minor ? (
                <Row
                  icon="calendar"
                  label={t('remWeekly')}
                  sub={t('remWeeklySub')}
                  right={<Ltr><Switch on={s.weeklyReview && !s.calmMode} onPress={() => update({ weeklyReview: !s.weeklyReview, calmMode: false })} label={t('remWeekly')} /></Ltr>}
                />
              ) : null}
              <Row
                icon="camera"
                label={t('remPhoto')}
                sub={t('remPhotoSub')}
                right={<Ltr><Switch on={s.photoMoment ?? !minor} onPress={() => update({ photoMoment: !(s.photoMoment ?? !minor) })} label={t('remPhoto')} /></Ltr>}
              />
              <Row
                icon="leaf"
                label={t('remCalm')}
                sub={t('remCalmSub')}
                right={<Ltr><Switch on={s.calmMode} onPress={() => update({ calmMode: !s.calmMode })} label={t('remCalm')} /></Ltr>}
                last
              />
            </Section>

            <Section title={t('remQuiet')}>
              <Text style={[st2.small, { paddingTop: 14 }]}>{t('remQuietSub', { start: fmtMinute(quiet.start, lang), end: fmtMinute(quiet.end, lang) })}</Text>
              <Text style={st2.label}>{t('remQuietStart')}</Text>
              <View style={st2.chips}>
                {QUIET_STARTS.filter((m) => !minor || m <= MINOR_QUIET.start).map((m) => (
                  <Chip key={m} on={s.quietStart === m} label={fmtMinute(m, lang)} onPress={() => update({ quietStart: m })} />
                ))}
              </View>
              <Text style={st2.label}>{t('remQuietEnd')}</Text>
              <View style={[st2.chips, { paddingBottom: 16 }]}>
                {QUIET_ENDS.filter((m) => !minor || m >= MINOR_QUIET.end).map((m) => (
                  <Chip key={m} on={s.quietEnd === m} label={fmtMinute(m, lang)} onPress={() => update({ quietEnd: m })} />
                ))}
              </View>
            </Section>

            <Section title={t('remTemp')}>
              <Row
                icon="moon"
                label={t('remTemp')}
                sub={temp ? t('remTempUntil', { date: fmtDay(temp, lang) }) : t('remTempSub')}
                right={
                  <Ltr>
                    <Switch
                      on={!!temp}
                      onPress={() => update(temp ? { tempAt: null, tempUntil: null } : { tempAt: s.tempAt ?? 21 * 60, tempUntil: plusDays(6) })}
                      label={t('remTemp')}
                    />
                  </Ltr>
                }
                last={!temp}
              />
              {temp ? (
                <>
                  <View style={st2.moment}>
                    <Stepper label={t('remEarlier')} icon="minus" onPress={() => update({ tempAt: ((s.tempAt ?? 21 * 60) + 24 * 60 - 15) % (24 * 60) })} />
                    <View style={{ alignItems: 'center', flex: 1 }}>
                      <Text style={st2.bigTime}>{fmtMinute(s.tempAt ?? 21 * 60, lang)}</Text>
                    </View>
                    <Stepper label={t('remLater')} icon="plus" onPress={() => update({ tempAt: ((s.tempAt ?? 21 * 60) + 15) % (24 * 60) })} />
                  </View>
                  <View style={[st2.chips, { paddingBottom: 16 }]}>
                    <Chip on={s.tempUntil === plusDays(6)} label={t('remPause7')} onPress={() => update({ tempUntil: plusDays(6) })} />
                    <Chip on={s.tempUntil === plusDays(13)} label={t('remTemp14')} onPress={() => update({ tempUntil: plusDays(13) })} />
                    <Chip on={s.tempUntil === plusDays(29)} label={t('remTemp30')} onPress={() => update({ tempUntil: plusDays(29) })} />
                  </View>
                </>
              ) : null}
            </Section>

            <Section title={t('remPause')}>
              {paused ? (
                <View style={st2.pauseRow}>
                  <Text style={[st2.small, { flex: 1 }]}>{t('remPaused', { date: fmtDay(paused, lang) })}</Text>
                  <Pressable accessibilityRole="button" onPress={() => update({ pausedUntil: null })} style={st2.linkBtn} hitSlop={6}>
                    <Text style={st2.linkText}>{t('remResume')}</Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  <Text style={[st2.small, { paddingTop: 14 }]}>{t('remPauseSub')}</Text>
                  <View style={[st2.chips, { paddingBottom: 16 }]}>
                    <Chip on={false} label={t('remPauseToday')} onPress={() => update({ pausedUntil: plusDays(0) })} />
                    <Chip on={false} label={t('remPause3')} onPress={() => update({ pausedUntil: plusDays(2) })} />
                    <Chip on={false} label={t('remPause7')} onPress={() => update({ pausedUntil: plusDays(6) })} />
                  </View>
                </>
              )}
            </Section>

            <Section title={t('remNext')}>
              <Text style={[st2.small, { paddingTop: 14 }]}>{t('remNextSub')}</Text>
              {next.length ? (
                next.map((p, i) => {
                  const text = render(p, lang);
                  return (
                    <View key={p.id} style={[st2.next, i === next.length - 1 && { borderBottomWidth: 0 }]}>
                      <Text style={st2.nextWhen}>{fmtWhen(p.at, lang)}</Text>
                      <Text style={st2.nextTitle}>{text.title}</Text>
                      <Text style={st2.small}>{text.body}</Text>
                      <Text style={st2.reason}>{t(REASON[p.type])}</Text>
                    </View>
                  );
                })
              ) : (
                <Text style={[st2.small, { paddingVertical: 16 }]}>{t('remNextEmpty')}</Text>
              )}
            </Section>
          </>
        ) : null}

        <Section title={t('remLanguage')}>
          <Row icon="globe" label={t('remLanguage')} sub={DICTS[lang].langName} onPress={() => setLangOpen(true)} last />
        </Section>
      </ScrollView>
      <LanguageSheet visible={langOpen} onClose={() => setLangOpen(false)} />
    </SafeAreaView>
  );
}

/** Les interrupteurs gardent le même sens dans toutes les langues. */
function Ltr({ children }: { children: React.ReactNode }) {
  return <View style={{ direction: 'ltr' }}>{children}</View>;
}

function Note({ icon, text }: { icon: GlyphName; text: string }) {
  return (
    <View style={st2.note} accessibilityLiveRegion="polite">
      <Glyph name={icon} size={18} color={colors.accent} />
      <Text style={st2.noteText}>{text}</Text>
    </View>
  );
}

function Chip({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[st2.chip, on && st2.chipOn]}>
      <Text style={[st2.chipText, on && { color: colors.onBrand }]}>{label}</Text>
    </Pressable>
  );
}

function Stepper({ label, icon, onPress }: { label: string; icon: GlyphName; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={st2.stepper} hitSlop={4}>
      <Glyph name={icon} size={20} color={colors.ink} />
    </Pressable>
  );
}

const st2 = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingVertical: 8 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, color: colors.ink },
  body: { paddingHorizontal: space.lg, paddingBottom: 48 },
  intro: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.muted, marginTop: 4 },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.brandSoft, borderRadius: 18, padding: 14, marginTop: 14 },
  noteText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.ink },
  blocked: { paddingVertical: 14, gap: 8 },
  blockedText: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.danger },
  linkBtn: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.accent },
  moment: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 16 },
  bigTime: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 48, color: colors.ink, letterSpacing: -1 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted, marginTop: 14 },
  stepper: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 12 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.dark },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  pauseRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  next: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, gap: 2 },
  nextWhen: { fontFamily: fonts.semibold, fontSize: 12, color: colors.accent, textTransform: 'capitalize' },
  nextTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, color: colors.ink },
  reason: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, marginTop: 2 },
});
