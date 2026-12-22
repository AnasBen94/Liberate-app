import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { Directions, GestureDetector, useFlingGesture } from 'react-native-gesture-handler';
import Animated, { ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, Glyph, Wordmark } from '@/components/brand';
import { BirthdateField, type BirthParts } from '@/components/birthdate-field';
import { PressableScale } from '@/components/motion';
import { QuestTile } from '@/components/quest-tile';
import { Checkbox } from '@/components/ui';
import { translate } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import { PortraitPicker } from '@/features/profile/PortraitPicker';
import type { PortraitId } from '@/lib/portraits';
import { track } from '@/lib/analytics';
import { ageFrom, checkBirthdate, splitBirthdate } from '@/lib/birthdate';
import { tap, warn } from '@/lib/device';
import { emptyDraft, firstSteps, profileFromDraft, resumeStep, type FirstDraft, type FirstStep } from '@/lib/firstRun';
import { buildPlan } from '@/lib/plan';
import { MAX_GOALS, MIN_AGE, emptyProfile, isEmail } from '@/lib/profile';
import { paywallEnabled } from '@/lib/purchases';
import { questsFor } from '@/lib/quests';
import { isSupabaseConfigured, sendEmailCode, verifyEmailCode } from '@/lib/supabase';
import { pullAccount } from '@/lib/sync';
import type { Genre, GoalId } from '@/lib/types';
import { useApp } from '@/store/app';
import { colors, domainPastel, fonts } from '@/theme';

import { fmtMinute } from '../notifications/format';
import { momentsFor } from '../notifications/options';
import { enableReminders } from '../notifications/scheduler';

import { DemoCard, DemoOutcome, WelcomeArt } from './art';
import { DOMAIN_KEY, GOAL_CONTENT, questTitle, withName } from './content';
import { SurveyStep } from './Survey';
import { isSurveyPart, partFlow, suggestGoals, type SurveyPart } from '@/lib/survey';
import { tr } from '@/i18n/tr';
import { EASE_IN_OUT, EASE_OUT, Footer, LanguageChip, LanguageSheet, MOTION, PrimaryButton, StepTitle, TextButton, TopBar, itemEnter, screenEnter, selectEnter } from './kit';

/**
 * Premier lancement : révélation de la marque, accueil, démo, trois questions, aperçu de la journée,
 * compte facultatif. L'étape et les réponses sont enregistrées à chaque pas : si l'appli est fermée,
 * on reprend au même endroit. Une personne déjà inscrite ne le revoit jamais.
 */

// La révélation n'a lieu qu'une fois par lancement de l'appli.
let revealPlayed = false;

const ACCOUNTS = isSupabaseConfigured;

export function FirstLaunch() {
  const { t, lang, rtl } = useI18n();
  const run = useApp((s) => s.firstRun);
  const setFirstRun = useApp((s) => s.setFirstRun);
  const reduced = useReducedMotion();

  const [step, setStep] = useState<FirstStep>(() => resumeStep(run, { accounts: ACCOUNTS }));
  const [dir, setDir] = useState<1 | -1>(1);
  const [reveal, setReveal] = useState(() => !revealPlayed && !reduced && step === 'welcome');
  const [langOpen, setLangOpen] = useState(false);
  const [swipeLock, setSwipeLock] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Mini-volet affiché dans une partie du questionnaire (une question par écran).
  const [sub, setSub] = useState(0);
  const lastNav = useRef(0);

  useEffect(() => {
    revealPlayed = true;
  }, []);

  const draft = run.draft;
  const steps = firstSteps(draft, { accounts: ACCOUNTS });
  const index = steps.indexOf(step);

  const setDraft = useCallback(
    (patch: Partial<FirstDraft>) => setFirstRun({ draft: { ...useApp.getState().firstRun.draft, ...patch } }),
    [setFirstRun],
  );

  // Une seule navigation à la fois : un double appui ne saute pas d'étape.
  const go = useCallback(
    (to: FirstStep, d: 1 | -1) => {
      const now = Date.now();
      if (now - lastNav.current < MOTION.screen) return;
      lastNav.current = now;
      Keyboard.dismiss();
      setDir(d);
      if (isSurveyPart(to)) setSub(d === 1 ? 0 : partFlow(to, useApp.getState().firstRun.draft.survey ?? {}).length);
      setStep(to);
      setFirstRun({ step: to });
    },
    [setFirstRun],
  );

  const finish = useCallback(
    (uid: string | null) => {
      const st = useApp.getState();
      const d = st.firstRun.draft;
      const profile = profileFromDraft(d, emptyProfile());
      const plan = buildPlan(profile);
      const coach = withName(translate(lang, 'coachWelcome', { count: questsFor(profile, plan).length }), profile.prenom);
      st.completeOnboarding(profile, plan, uid ?? d.userId, coach);
      // Les réponses sont dans le profil : le brouillon (e-mail compris) n'a plus à être gardé.
      st.setFirstRun({ step: 'done', draft: emptyDraft() });
      router.replace(paywallEnabled ? '/paywall?from=onboarding' : '/(tabs)');
    },
    [lang],
  );

  /** Étape terminée (ou passée) : on mesure, puis on va à la suivante du parcours. */
  const advance = useCallback(
    (from: FirstStep, opts: { skipped?: boolean; props?: Record<string, unknown> } = {}) => {
      const fr = useApp.getState().firstRun;
      if (opts.skipped) {
        track('onboarding_step_skipped', { step: from });
        if (!fr.skipped.includes(from)) setFirstRun({ skipped: [...fr.skipped, from] });
      } else {
        track('onboarding_step_completed', { step: from, ...opts.props });
      }
      const list = firstSteps(fr.draft, { accounts: ACCOUNTS });
      const to = list[list.indexOf(from) + 1];
      if (to) go(to, 1);
      else finish(null);
    },
    [finish, go, setFirstRun],
  );

  const back = useCallback(() => {
    if (isSurveyPart(step) && sub > 0) return setSub(sub - 1);
    if (step === 'signin') return go('welcome', -1);
    if (step === 'signinCode') return go('signin', -1);
    const list = firstSteps(useApp.getState().firstRun.draft, { accounts: ACCOUNTS });
    const i = list.indexOf(step);
    if (i > 0) go(list[i - 1], -1);
  }, [go, step, sub]);

  // Bouton retour d'Android : étape précédente ; sur l'accueil, comportement normal du système.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'welcome') return false;
      back();
      return true;
    });
    return () => sub.remove();
  }, [back, step]);

  // Glisser vers l'arrière (vers la droite, vers la gauche en arabe) pour revenir.
  const fling = useFlingGesture({
    direction: rtl ? Directions.LEFT : Directions.RIGHT,
    enabled: step !== 'welcome' && step !== 'demo' && !swipeLock,
    runOnJS: true,
    onActivate: () => back(),
  });

  const start = () => {
    track('onboarding_started', { lang });
    advance('welcome');
  };
  const skipIntro = () => {
    track('onboarding_started', { lang });
    track('onboarding_step_skipped', { step: 'demo' });
    go('health', 1);
  };
  const signIn = () => {
    track('onboarding_started', { lang, signin: true });
    go('signin', 1);
  };

  const head = { onBack: back, progress: index <= 0 ? 0 : index / Math.max(1, steps.length - 1), total: steps.length - 1, index: Math.max(1, index) };

  /** Fin du questionnaire : objectifs présélectionnés d'après les réponses, si rien n'est encore choisi. */
  const leaveSurvey = (from: SurveyPart, skipped: boolean) => {
    if (from === 'focus') {
      const d = useApp.getState().firstRun.draft;
      const goals = suggestGoals(d.survey ?? {});
      if (!d.goals.length && goals.length) {
        setDraft({ goals });
        setNotice(tr('On a présélectionné tes objectifs d\'après tes réponses. Change-les si tu veux.'));
      }
    }
    advance(from, skipped ? { skipped: true } : { props: { answered: Object.keys(useApp.getState().firstRun.draft.survey ?? {}).length } });
  };

  let body: ReactNode;
  switch (step) {
    case 'health':
    case 'social':
    case 'focus': {
      const part = step;
      body = (
        <>
          <Head {...head} onSkip={() => leaveSurvey(part, true)} />
          <SurveyStep
            key={part}
            part={part}
            sub={sub}
            answers={draft.survey ?? {}}
            onChange={(survey) => setDraft({ survey })}
            onSub={setSub}
            onDone={() => leaveSurvey(part, false)}
          />
        </>
      );
      break;
    }
    case 'welcome':
      body = <Welcome onStart={start} onSkip={skipIntro} onSignIn={ACCOUNTS ? signIn : undefined} onLang={() => setLangOpen(true)} revealing={reveal} />;
      break;
    case 'demo':
      body = (
        <>
          <Head {...head} />
          <Demo
            done={run.demoDone}
            onLock={setSwipeLock}
            onDone={() => {
              if (!useApp.getState().firstRun.demoDone) track('onboarding_demo_completed');
              setFirstRun({ demoDone: true });
            }}
            onNext={() => advance('demo', { skipped: !useApp.getState().firstRun.demoDone })}
          />
        </>
      );
      break;
    case 'goals':
      body = (
        <>
          <Head {...head} />
          <Goals
            value={draft.goals}
            notice={notice}
            onChange={(goals) => setDraft({ goals })}
            onNext={() => {
              setNotice(null);
              advance('goals', { props: { count: draft.goals.length } });
            }}
          />
        </>
      );
      break;
    case 'name':
      body = (
        <>
          <Head
            {...head}
            onSkip={() => {
              setDraft({ prenom: '' });
              advance('name', { skipped: true });
            }}
          />
          <NameStep value={draft.prenom} portrait={draft.portrait ?? null} rtl={rtl} onChange={(prenom) => setDraft({ prenom })} onPortrait={(portrait) => setDraft({ portrait })} onNext={() => advance('name')} />
        </>
      );
      break;
    case 'birth':
      body = (
        <>
          <Head {...head} />
          <BirthStep
            value={draft.naissance}
            ymd={lang === 'zh'}
            onNext={(iso) => {
              setDraft({ naissance: iso });
              advance('birth');
            }}
          />
        </>
      );
      break;
    case 'body':
      body = (
        <>
          <Head
            {...head}
            onSkip={() => {
              setDraft({ genre: null, tailleCm: null, poidsKg: null });
              advance('body', { skipped: true });
            }}
          />
          <BodyStep
            draft={draft}
            onNext={(genre, tailleCm, poidsKg) => {
              setDraft({ genre, tailleCm, poidsKg });
              advance('body');
            }}
          />
        </>
      );
      break;
    case 'preview':
      body = (
        <>
          <Head {...head} />
          <Preview
            draft={draft}
            onChange={setDraft}
            onNext={() => {
              track('onboarding_personalization_completed', { goals: draft.goals.length, health: draft.sante, lang });
              advance('preview');
            }}
          />
        </>
      );
      break;
    case 'moment':
      body = (
        <>
          <Head {...head} />
          <MomentStep
            value={draft.remindAt ?? 19 * 60}
            minor={!!draft.naissance && ageFrom(draft.naissance, new Date()) < 18}
            onChange={(remindAt) => setDraft({ remindAt })}
            onAllow={async () => {
              const at = useApp.getState().firstRun.draft.remindAt ?? 19 * 60;
              useApp.getState().updateSettings({ reminderAt: at });
              const granted = await enableReminders('onboarding');
              setDraft({ remind: granted });
              if (granted) advance('moment', { props: { reminders: true } });
              return granted;
            }}
            onLater={() => {
              setDraft({ remind: false });
              advance('moment', { skipped: true });
            }}
            onNext={() => advance('moment', { props: { reminders: false } })}
          />
        </>
      );
      break;
    case 'account':
      body = (
        <>
          <Head {...head} />
          <EmailStep
            title={t('accountTitle')}
            text={t('accountText')}
            initial={draft.email}
            onSent={(email) => {
              setDraft({ email });
              advance('account');
            }}
            onLater={() => {
              track('onboarding_step_skipped', { step: 'account' });
              finish(null);
            }}
          />
        </>
      );
      break;
    case 'code':
      body = (
        <>
          <Head {...head} />
          <CodeStep
            email={draft.email}
            onVerified={(uid) => {
              track('onboarding_step_completed', { step: 'code' });
              finish(uid);
            }}
          />
        </>
      );
      break;
    case 'signin':
      body = (
        <>
          <Head {...head} />
          <EmailStep title={t('signInTitle')} text={t('signInText')} initial={draft.email} onSent={(email) => (setDraft({ email }), go('signinCode', 1))} />
        </>
      );
      break;
    case 'signinCode':
      body = (
        <>
          <Head {...head} />
          <CodeStep
            email={draft.email}
            onVerified={async (uid) => {
              if (!uid) return go('goals', 1);
              const account = await pullAccount(uid);
              if (account) {
                track('onboarding_signin', { restored: true });
                useApp.getState().restoreAccount(account, uid);
                router.replace('/');
                return;
              }
              track('onboarding_signin', { restored: false });
              setDraft({ userId: uid });
              setNotice(t('signInEmpty'));
              go('goals', 1);
            }}
          />
        </>
      );
      break;
    default:
      body = null;
  }

  return (
    <GestureDetector gesture={fling}>
      <View style={[st.root, step === 'welcome' && { backgroundColor: colors.brand }, { direction: rtl ? 'rtl' : 'ltr' }]}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Animated.View key={step} style={{ flex: 1 }} entering={step === 'welcome' && reveal ? undefined : screenEnter(dir, rtl)}>
            {body}
          </Animated.View>
        </KeyboardAvoidingView>
        {reveal ? <Reveal onDone={() => setReveal(false)} /> : null}
        <LanguageSheet visible={langOpen} onClose={() => setLangOpen(false)} />
      </View>
    </GestureDetector>
  );
}

/** Haut d'étape : zone de sécurité, retour, progression et « Passer » si l'étape est facultative. */
function Head(props: { onBack: () => void; progress: number; total: number; index: number; onSkip?: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top }}>
      <TopBar {...props} />
    </View>
  );
}

/* ------------------------------------------------------------------ 00 · révélation */

/** Le logo apparaît (0,94 → 1), puis le voile violet se retire sur l'accueil, de la même couleur. */
function Reveal({ onDone }: { onDone: () => void }) {
  const scale = useSharedValue(0.94);
  const opacity = useSharedValue(0);
  const veil = useSharedValue(1);
  useEffect(() => {
    opacity.value = withTiming(1, { duration: 500, easing: EASE_OUT, reduceMotion: ReduceMotion.System });
    scale.value = withTiming(1, { duration: 700, easing: EASE_OUT, reduceMotion: ReduceMotion.System });
    veil.value = withDelay(850, withTiming(0, { duration: MOTION.screen, easing: EASE_IN_OUT, reduceMotion: ReduceMotion.System }));
    const id = setTimeout(onDone, 850 + MOTION.screen + 40);
    return () => clearTimeout(id);
  }, [onDone, opacity, scale, veil]);
  const logo = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value + (1 - veil.value) * 0.06 }] }));
  const cover = useAnimatedStyle(() => ({ opacity: veil.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, st.reveal, cover]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={logo}>
        <AppIcon size={96} />
      </Animated.View>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ 01 · accueil */

function Welcome({ onStart, onSkip, onSignIn, onLang, revealing }: { onStart: () => void; onSkip: () => void; onSignIn?: () => void; onLang: () => void; revealing: boolean }) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [artH, setArtH] = useState(0);
  const scale = artH ? Math.max(0.6, Math.min(1.05, (artH - 12) / 392, (width - 40) / 300)) : 1;
  const big = height >= 760 && width >= 370;
  // Après la révélation, le contenu arrive en cascade ; sinon il est déjà là.
  const enter = (i: number) => (revealing ? itemEnter(i + 12) : itemEnter(i));
  return (
    <View style={{ flex: 1 }}>
      <View style={[st.wTop, { paddingTop: insets.top + 6 }]}>
        <LanguageChip light onPress={onLang} />
        <View accessibilityRole="header" accessibilityLabel={tr('Liberate')}>
          <Wordmark height={22} color={colors.onBrand} />
        </View>
        <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={8} style={st.wSkip}>
          <Text style={st.wSkipText}>{t('skip')}</Text>
        </Pressable>
      </View>
      <View style={st.wArt} onLayout={(e) => setArtH(e.nativeEvent.layout.height)}>
        {artH ? (
          <Animated.View entering={enter(0)}>
            <WelcomeArt scale={scale} />
          </Animated.View>
        ) : null}
      </View>
      <Animated.View entering={enter(1)} style={st.wSheet}>
        <Text accessibilityRole="header" style={[st.wTitle, !big && { fontSize: 34, lineHeight: 40 }]}>{t('welcomeTitle')}</Text>
        <Text style={st.wText}>{t('welcomeText')}</Text>
        <View style={{ height: 20 }} />
        <PrimaryButton label={t('welcomeCta')} onPress={onStart} tone="dark" icon="arrow" />
        {onSignIn ? <TextButton label={t('welcomeSignIn')} onPress={onSignIn} /> : null}
        <View style={{ height: Math.max(insets.bottom, 12) }} />
      </Animated.View>
    </View>
  );
}

/* ------------------------------------------------------------------ 02 · démo */

function Demo({ done, onDone, onLock, onNext }: { done: boolean; onDone: () => void; onLock: (l: boolean) => void; onNext: () => void }) {
  const { t } = useI18n();
  return (
    <>
      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
        <Animated.View entering={itemEnter(0)}>
          <StepTitle title={t('demoTitle')} text={t('demoText')} />
        </Animated.View>
        <Animated.View entering={itemEnter(1)} style={{ marginTop: 24 }}>
          <DemoCard onDone={onDone} onLock={onLock} />
        </Animated.View>
        {done ? (
          <Animated.View entering={itemEnter(0)} style={{ marginTop: 14 }}>
            <DemoOutcome />
          </Animated.View>
        ) : null}
      </ScrollView>
      <Footer>
        <PrimaryButton label={t('demoCta')} onPress={onNext} tone={done ? 'brand' : 'dark'} />
      </Footer>
    </>
  );
}

/* ------------------------------------------------------------------ 03 · questions */

function Goals({ value, onChange, onNext, notice }: { value: GoalId[]; onChange: (g: GoalId[]) => void; onNext: () => void; notice: string | null }) {
  const { t } = useI18n();
  const [maxHit, setMaxHit] = useState(false);
  useEffect(() => {
    if (!maxHit) return;
    const id = setTimeout(() => setMaxHit(false), 2600);
    return () => clearTimeout(id);
  }, [maxHit]);
  const toggle = (g: GoalId) => {
    if (value.includes(g)) {
      tap();
      onChange(value.filter((x) => x !== g));
    } else if (value.length >= MAX_GOALS) {
      warn();
      setMaxHit(true);
    } else {
      tap();
      onChange([...value, g]);
    }
  };
  return (
    <>
      <ScrollView contentContainerStyle={st.body}>
        {notice ? (
          <View style={st.notice} accessibilityLiveRegion="polite">
            <Glyph name="spark" size={18} color={colors.accent} />
            <Text style={st.noticeText}>{notice}</Text>
          </View>
        ) : null}
        <Animated.View entering={itemEnter(0)}>
          <StepTitle title={t('goalsTitle')} text={t('goalsText')} />
        </Animated.View>
        <View style={st.grid}>
          {GOAL_CONTENT.map((g, i) => {
            const on = value.includes(g.id);
            return (
              <Animated.View key={g.id} entering={itemEnter(i + 1)} style={st.cell}>
                <PressableScale
                  haptic={false}
                  scaleTo={0.97}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={t(g.label)}
                  onPress={() => toggle(g.id)}
                  style={[st.goal, on && { backgroundColor: domainPastel[g.domain], borderColor: colors.accent }]}
                >
                  <View style={[st.goalIcon, { backgroundColor: on ? colors.onBrand : domainPastel[g.domain] }]}>
                    <Glyph name={g.icon} size={22} color={colors.onPastel} />
                  </View>
                  <Text style={[st.goalText, on && { color: colors.onPastel }]} numberOfLines={3}>{t(g.label)}</Text>
                  {on ? (
                    <Animated.View entering={selectEnter} style={st.goalCheck}>
                      <Glyph name="check" size={14} color={colors.onBrand} strokeWidth={3} />
                    </Animated.View>
                  ) : null}
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>
      <Footer>
        {maxHit ? (
          <Text style={st.hint} accessibilityLiveRegion="polite">
            {t('goalsMax')}
          </Text>
        ) : null}
        <PrimaryButton label={t('next')} onPress={onNext} disabled={value.length === 0} />
      </Footer>
    </>
  );
}

function NameStep({ value, portrait, onChange, onPortrait, onNext, rtl }: { value: string; portrait: PortraitId | null; onChange: (v: string) => void; onPortrait: (id: PortraitId) => void; onNext: () => void; rtl: boolean }) {
  const { t } = useI18n();
  const ok = value.trim().length > 0;
  return (
    <>
      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
        <Animated.View entering={itemEnter(0)}>
          <StepTitle title={t('nameTitle')} text={t('nameText')} />
        </Animated.View>
        <Animated.View entering={itemEnter(1)} style={{ marginTop: 28 }}>
          <TextInput
            value={value}
            onChangeText={(v) => onChange(v.replace(/\s{2,}/g, ' ').slice(0, 30))}
            placeholder={t('namePlaceholder')}
            placeholderTextColor={colors.placeholder}
            autoFocus
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
            returnKeyType="next"
            onSubmitEditing={() => ok && onNext()}
            accessibilityLabel={t('namePlaceholder')}
            maxLength={30}
            style={[st.input, { textAlign: rtl ? 'right' : 'left' }]}
          />
        </Animated.View>
        <Animated.View entering={itemEnter(2)} style={{ marginTop: 20 }}>
          <PortraitPicker row value={portrait} onPick={onPortrait} />
        </Animated.View>
      </ScrollView>
      <Footer>
        <PrimaryButton label={t('next')} onPress={onNext} disabled={!ok} />
      </Footer>
    </>
  );
}

function BirthStep({ value, ymd, onNext }: { value: string | null; ymd: boolean; onNext: (iso: string) => void }) {
  const { t } = useI18n();
  const [parts, setParts] = useState<BirthParts>(() => splitBirthdate(value));
  const [error, setError] = useState<string | null>(null);
  const filled = !!parts.day && !!parts.month && parts.year.length === 4;
  const submit = () => {
    const r = checkBirthdate(parts.day, parts.month, parts.year);
    if (!r.ok) {
      warn();
      setError(r.error === 'young' ? t('birthTooYoung', { n: MIN_AGE }) : t('birthInvalid'));
      return;
    }
    onNext(r.iso);
  };
  return (
    <>
      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
        <Animated.View entering={itemEnter(0)}>
          <StepTitle title={t('birthTitle')} text={t('birthText')} />
        </Animated.View>
        <Animated.View entering={itemEnter(1)} style={{ marginTop: 28 }}>
          <BirthdateField
            value={parts}
            onChange={(v) => {
              setParts(v);
              setError(null);
            }}
            labels={{ day: t('day'), month: t('month'), year: t('year') }}
            order={ymd ? 'ymd' : 'dmy'}
            error={error}
            autoFocus
          />
        </Animated.View>
      </ScrollView>
      <Footer>
        <PrimaryButton label={t('next')} onPress={submit} disabled={!filled} />
      </Footer>
    </>
  );
}

const SEXES: { genre: Genre; key: 'sexFemale' | 'sexMale' | 'sexNone' }[] = [
  { genre: 'Femme', key: 'sexFemale' },
  { genre: 'Homme', key: 'sexMale' },
  { genre: 'Je préfère ne pas dire', key: 'sexNone' },
];

function BodyStep({ draft, onNext }: { draft: FirstDraft; onNext: (g: Genre, h: number, w: number) => void }) {
  const { t } = useI18n();
  const [genre, setGenre] = useState<Genre | null>(draft.genre);
  const [h, setH] = useState(draft.tailleCm ? String(draft.tailleCm) : '');
  const [w, setW] = useState(draft.poidsKg ? String(draft.poidsKg) : '');
  const [error, setError] = useState(false);
  const submit = () => {
    const hn = Number(h);
    const wn = Number(w.replace(',', '.'));
    if (!genre || !(hn >= 120 && hn <= 230) || !(wn >= 30 && wn <= 300)) {
      warn();
      setError(true);
      return;
    }
    onNext(genre, Math.round(hn), Math.round(wn * 10) / 10);
  };
  return (
    <>
      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
        <Animated.View entering={itemEnter(0)}>
          <StepTitle title={t('bodyTitle')} text={t('bodyText')} />
        </Animated.View>
        <Animated.View entering={itemEnter(1)} style={{ marginTop: 24, gap: 10 }} accessibilityRole="radiogroup">
          {SEXES.map((s) => {
            const on = genre === s.genre;
            return (
              <Pressable
                key={s.genre}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => {
                  tap();
                  setGenre(s.genre);
                  setError(false);
                }}
                style={[st.option, on && st.optionOn]}
              >
                <Text style={st.optionText}>{t(s.key)}</Text>
                <View style={[st.radio, on && st.radioOn]}>{on ? <View style={st.radioDot} /> : null}</View>
              </Pressable>
            );
          })}
        </Animated.View>
        <Animated.View entering={itemEnter(2)} style={st.row2}>
          <NumberField label={t('height')} value={h} onChange={(v) => (setH(v.replace(/\D/g, '').slice(0, 3)), setError(false))} />
          <NumberField label={t('weight')} value={w} decimal onChange={(v) => (setW(v.replace(/[^\d.,]/g, '').slice(0, 5)), setError(false))} />
        </Animated.View>
        {error ? (
          <Text style={st.error} accessibilityLiveRegion="polite">
            {t('bodyInvalid')}
          </Text>
        ) : null}
      </ScrollView>
      <Footer>
        <PrimaryButton label={t('next')} onPress={submit} disabled={!genre || !h || !w} />
      </Footer>
    </>
  );
}

function NumberField({ label, value, onChange, decimal }: { label: string; value: string; onChange: (v: string) => void; decimal?: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={st.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
        inputMode={decimal ? 'decimal' : 'numeric'}
        accessibilityLabel={label}
        style={[st.input, { textAlign: 'center' }]}
      />
    </View>
  );
}

/* ------------------------------------------------------------------ 04 · aperçu personnalisé */

function Preview({ draft, onChange, onNext }: { draft: FirstDraft; onChange: (p: Partial<FirstDraft>) => void; onNext: () => void }) {
  const { t, lang } = useI18n();
  const [termsErr, setTermsErr] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  // Les vraies quêtes que l'appli va proposer, calculées avec le vrai moteur.
  const quests = useMemo(() => {
    const p = profileFromDraft(draft, emptyProfile());
    return questsFor(p, buildPlan(p)).slice(0, 4);
  }, [draft]);
  const benefits = GOAL_CONTENT.filter((g) => draft.goals.includes(g.id)).slice(0, 3);
  const title = draft.prenom.trim() ? t('previewTitleName', { name: draft.prenom.trim() }) : t('previewTitle');
  const cols = [quests.filter((_, i) => i % 2 === 0), quests.filter((_, i) => i % 2 === 1)];
  const submit = () => {
    if (!draft.cgu) {
      warn();
      setTermsErr(true);
      // Les cases sont sous les quêtes : on les amène à l'écran.
      requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));
      return;
    }
    onNext();
  };
  return (
    <>
      <ScrollView ref={scroll} contentContainerStyle={st.body}>
        <Animated.View entering={itemEnter(0)}>
          <StepTitle title={title} text={t('previewText')} />
        </Animated.View>
        <View style={st.bento}>
          {cols.map((col, c) => (
            <View key={c} style={{ flex: 1, gap: 12 }}>
              {col.map((q, j) => (
                <Animated.View key={q.id} entering={itemEnter(1 + j * 2 + c)}>
                  <QuestTile q={q} tall={false} title={questTitle(q, lang)} tag={t(DOMAIN_KEY[q.domain])} showDetail={lang === 'fr'} />
                </Animated.View>
              ))}
            </View>
          ))}
        </View>
        <Animated.View entering={itemEnter(6)} style={st.benefits}>
          {benefits.map((b) => (
            <View key={b.id} style={st.benefit}>
              <View style={st.benefitIcon}>
                <Glyph name="check" size={14} color={colors.onBrand} strokeWidth={3} />
              </View>
              <Text style={st.benefitText}>{t(b.benefit)}</Text>
            </View>
          ))}
        </Animated.View>
        <Animated.View entering={itemEnter(7)} style={{ marginTop: 18, gap: 4 }}>
          <Checkbox
            checked={draft.cgu}
            onChange={(v) => {
              onChange({ cgu: v });
              if (v) setTermsErr(false);
            }}
          >
            {t('terms')}
          </Checkbox>
          <Checkbox checked={draft.sante} onChange={(v) => onChange({ sante: v })}>
            {t('health')}
          </Checkbox>
          {termsErr ? (
            <Text style={st.error} accessibilityLiveRegion="polite">
              {t('termsNeeded')}
            </Text>
          ) : null}
        </Animated.View>
      </ScrollView>
      <Footer>
        <PrimaryButton label={t('previewCta')} onPress={submit} tone="brand" icon="arrow" />
      </Footer>
    </>
  );
}

/* ------------------------------------------------------------------ moment des rappels */

/**
 * Le moment du rappel, choisi par la personne : un déclencheur stable chaque jour aide l'habitude.
 * L'autorisation du système n'est demandée qu'après cet écran, qui dit ce qu'on enverra et ce qu'on n'enverra pas.
 */
function MomentStep({
  value,
  minor,
  onChange,
  onAllow,
  onLater,
  onNext,
}: {
  value: number;
  minor: boolean;
  onChange: (at: number) => void;
  onAllow: () => Promise<boolean>;
  onLater: () => void;
  onNext: () => void;
}) {
  const { t, lang } = useI18n();
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);
  return (
    <>
      <ScrollView contentContainerStyle={st.body}>
        <Animated.View entering={itemEnter(0)}>
          <StepTitle title={t('momentTitle')} text={t('momentText')} />
        </Animated.View>
        <View style={{ marginTop: 24, gap: 10 }} accessibilityRole="radiogroup">
          {momentsFor(minor).map((m, i) => {
            const on = value === m.at;
            return (
              <Animated.View key={m.key} entering={itemEnter(i + 1)}>
                <PressableScale
                  haptic={false}
                  scaleTo={0.97}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${t(m.key)}, ${fmtMinute(m.at, lang)}`}
                  onPress={() => {
                    tap();
                    onChange(m.at);
                  }}
                  style={[st.moment, on && st.momentOn]}
                >
                  <View style={[st.goalIcon, { backgroundColor: on ? colors.surface : colors.brandSoft }]}>
                    <Glyph name={m.icon} size={22} color={colors.ink} />
                  </View>
                  <Text style={st.optionText}>{t(m.key)}</Text>
                  <Text style={st.momentTime}>{fmtMinute(m.at, lang)}</Text>
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>
        <Animated.View entering={itemEnter(6)} style={st.promise}>
          <Glyph name="bell" size={18} color={colors.accent} />
          <Text style={st.noticeText}>{t(minor ? 'momentMinor' : 'momentAdult')}</Text>
        </Animated.View>
        {denied ? (
          <Text style={st.error} accessibilityLiveRegion="polite">
            {t('momentDenied')}
          </Text>
        ) : null}
      </ScrollView>
      <Footer>
        {denied ? (
          <PrimaryButton label={t('next')} onPress={onNext} />
        ) : (
          <>
            <PrimaryButton
              label={t('momentAllow')}
              icon="bell"
              loading={busy}
              tone="brand"
              onPress={async () => {
                setBusy(true);
                const ok = await onAllow();
                setBusy(false);
                if (!ok) {
                  warn();
                  setDenied(true);
                }
              }}
            />
            <TextButton label={t('momentLater')} onPress={onLater} />
          </>
        )}
      </Footer>
    </>
  );
}

/* ------------------------------------------------------------------ compte (facultatif) */

function EmailStep({ title, text, initial, onSent, onLater }: { title: string; text: string; initial: string; onSent: (email: string) => void; onLater?: () => void }) {
  const { t } = useI18n();
  const [email, setEmail] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    if (!isEmail(email)) {
      warn();
      setError(t('emailInvalid'));
      return;
    }
    setBusy(true);
    const r = await sendEmailCode(email);
    setBusy(false);
    if (!r.ok) {
      warn();
      setError(t('sendFailed'));
      return;
    }
    onSent(email.trim());
  };
  return (
    <>
      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
        <Animated.View entering={itemEnter(0)}>
          <StepTitle title={title} text={text} />
        </Animated.View>
        <Animated.View entering={itemEnter(1)} style={{ marginTop: 28 }}>
          <Text style={st.label}>{t('email')}</Text>
          <TextInput
            value={email}
            onChangeText={(v) => (setEmail(v), setError(null))}
            keyboardType="email-address"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={submit}
            accessibilityLabel={t('email')}
            style={[st.input, { textAlign: 'left', writingDirection: 'ltr' }, error ? { borderColor: colors.danger } : null]}
          />
          {error ? (
            <Text style={st.error} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
        </Animated.View>
      </ScrollView>
      <Footer>
        <PrimaryButton label={t('sendCode')} onPress={submit} loading={busy} disabled={!email.trim()} />
        {onLater ? <TextButton label={t('later')} onPress={onLater} /> : null}
      </Footer>
    </>
  );
}

function CodeStep({ email, onVerified }: { email: string; onVerified: (uid: string | null) => void | Promise<void> }) {
  const { t } = useI18n();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  const verify = async () => {
    setBusy(true);
    const r = await verifyEmailCode(email, code);
    if (!r.ok) {
      setBusy(false);
      warn();
      setMsg({ text: t('codeBad'), bad: true });
      return;
    }
    await onVerified(r.userId);
    setBusy(false);
  };
  const resend = async () => {
    const r = await sendEmailCode(email);
    setMsg(r.ok ? { text: t('resent'), bad: false } : { text: t('sendFailed'), bad: true });
  };
  return (
    <>
      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
        <Animated.View entering={itemEnter(0)}>
          <StepTitle title={t('codeTitle')} text={t('codeText', { email })} />
        </Animated.View>
        <Animated.View entering={itemEnter(1)} style={{ marginTop: 28 }}>
          <TextInput
            value={code}
            onChangeText={(v) => (setCode(v.replace(/\D/g, '').slice(0, 6)), setMsg(null))}
            keyboardType="number-pad"
            inputMode="numeric"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            autoFocus
            maxLength={6}
            accessibilityLabel={t('codeTitle')}
            style={[st.input, st.code, msg?.bad ? { borderColor: colors.danger } : null]}
          />
          {msg ? (
            <Text style={[st.error, !msg.bad && { color: colors.success }]} accessibilityLiveRegion="polite">
              {msg.text}
            </Text>
          ) : null}
        </Animated.View>
      </ScrollView>
      <Footer>
        <PrimaryButton label={t('verify')} onPress={verify} loading={busy} disabled={code.length !== 6} />
        <TextButton label={t('resend')} onPress={resend} />
      </Footer>
    </>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  reveal: { backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  wTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, minHeight: 56 },
  wSkip: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  wSkipText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.onBrand },
  wArt: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  wSheet: { backgroundColor: colors.bg, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingHorizontal: 24, paddingTop: 28 },
  wTitle: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 46, color: colors.ink, letterSpacing: -0.8 },
  wText: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.muted, marginTop: 10 },
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 22, marginHorizontal: -6 },
  cell: { width: '50%', padding: 6 },
  goal: { minHeight: 108, borderRadius: 24, borderWidth: 2, borderColor: colors.surface, backgroundColor: colors.surface, padding: 14, justifyContent: 'space-between' },
  goalIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  goalText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.ink, marginTop: 10 },
  goalCheck: { position: 'absolute', top: 12, end: 12, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  hint: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink, textAlign: 'center', marginBottom: 8 },
  notice: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.brandSoft, borderRadius: 18, padding: 14, marginBottom: 18 },
  noticeText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.ink },
  input: { minHeight: 60, borderRadius: 20, borderWidth: 1.5, borderColor: colors.field, backgroundColor: colors.field, paddingHorizontal: 18, fontFamily: fonts.medium, fontSize: 20, color: colors.ink },
  code: { textAlign: 'center', letterSpacing: 10, fontSize: 28, fontFamily: fonts.semibold },
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted, marginBottom: 6 },
  error: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.danger, marginTop: 10 },
  option: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, borderRadius: 20, borderWidth: 2, borderColor: colors.surface, backgroundColor: colors.surface },
  optionOn: { borderColor: colors.accent },
  optionText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.accent },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.dark },
  row2: { flexDirection: 'row', gap: 12, marginTop: 20 },
  bento: { flexDirection: 'row', gap: 12, marginTop: 22 },
  moment: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, borderRadius: 22, borderWidth: 2, borderColor: colors.surface, backgroundColor: colors.surface },
  momentOn: { borderColor: colors.accent, backgroundColor: colors.brandSoft },
  momentTime: { marginStart: 'auto', fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  promise: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.surface, borderRadius: 18, padding: 14, marginTop: 18 },
  benefits: { marginTop: 18, gap: 10, backgroundColor: colors.surface, borderRadius: 24, padding: 16 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  benefitIcon: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.successFill, alignItems: 'center', justifyContent: 'center' },
  benefitText: { flex: 1, fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.ink },
});
