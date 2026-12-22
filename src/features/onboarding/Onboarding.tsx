import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import Animated from 'react-native-reanimated';

import { BirthdateField, type BirthParts } from '@/components/birthdate-field';
import { enableReminders } from '@/features/notifications/scheduler';
import { AppIcon, Glyph, Wordmark } from '@/components/brand';
import { Button, Checkbox, Choice, ChoiceGroup, Field, ProgressBar, Stepper, Txt } from '@/components/ui';
import { track } from '@/lib/analytics';
import { paywallEnabled } from '@/lib/purchases';
import { checkBirthdate, splitBirthdate } from '@/lib/birthdate';
import { buildPlan, kcalFloor, safeRythme } from '@/lib/plan';
import { GOALS, MAX_GOALS, STUDENT, emptyProfile, fmtHours, fmtNumber, fmtTime } from '@/lib/profile';
import { questsFor, welcomeCoach } from '@/lib/quests';
import { isSupabaseConfigured, sendEmailCode, verifyEmailCode } from '@/lib/supabase';
import type { GoalId, Plan, Profile } from '@/lib/types';
import { useApp } from '@/store/app';
import { QuestArt } from '@/components/quest-art';
import { DOMAIN_ART } from '@/lib/questArt';
import { colors, type DomainId, domainPastel, domains, fonts, pastel, radius, space } from '@/theme';
import { slideIn } from '@/theme/motion';

import {
  ACTIVITES,
  ALLERGIES,
  BLOCAGES,
  ENSEIGNES,
  FREQ_MORAL,
  GENRES,
  MATERIEL,
  NIVEAUX_ETUDES,
  NIVEAUX_SPORT,
  REGIMES,
  SOURCES,
  stepsFor,
  validate,
  type StepKey,
} from './steps';
import { tr } from '@/i18n/tr';

const toggle = <T,>(list: T[], v: T, max = Infinity): { list: T[]; blocked: boolean } => {
  if (list.includes(v)) return { list: list.filter((x) => x !== v), blocked: false };
  if (list.length >= max) return { list, blocked: true };
  return { list: [...list, v], blocked: false };
};

const num = (v: string) => {
  const n = parseFloat(v.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

export default function Onboarding({ edit = false, intro = false, demo = false }: { edit?: boolean; intro?: boolean; demo?: boolean }) {
  const stored = useApp((s) => s.profile);
  const storedPlan = useApp((s) => s.plan);
  const completeOnboarding = useApp((s) => s.completeOnboarding);
  const updateProfile = useApp((s) => s.updateProfile);
  const updatePlan = useApp((s) => s.updatePlan);

  const [p, setP] = useState<Profile>(() => (edit ? (JSON.parse(JSON.stringify(stored)) as Profile) : demo ? sampleProfile() : emptyProfile()));
  const [plan, setPlan] = useState<Plan>(() => (edit && storedPlan ? storedPlan : buildPlan(p)));
  const planLocked = useRef(false);
  const [i, setI] = useState(() => (demo ? stepsFor(sampleProfile(), { edit, needsCode: false, noWelcome: intro }).findIndex((s) => s.key === 'consent') : 0));
  const [showErr, setShowErr] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [birth, setBirth] = useState<BirthParts>(() => splitBirthdate(p.naissance));
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();

  const steps = useMemo(() => stepsFor(p, { edit, needsCode: isSupabaseConfigured, noWelcome: intro }), [p, edit, intro]);
  const idx = Math.min(i, steps.length - 1);
  const step = steps[idx];
  const check = validate(step.key, p, { code, birth });
  // Étapes où le bouton reste actif : un appui explique ce qui manque.
  const soft = ['compte', 'age', 'nutriMesures', 'nutriBut', 'code'].includes(step.key);
  const errorText = check.error ?? (check.ok ? null : tr('Complète cette étape pour continuer.'));

  // Nouvelle étape : on efface l'erreur et le message de la précédente.
  const [shownStep, setShownStep] = useState(step.key);
  if (shownStep !== step.key) {
    setShownStep(step.key);
    setShowErr(false);
    setNotice(null);
  }
  useEffect(() => {
    track('onboarding_step_viewed', { step: step.key, index: idx });
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [step.key, idx]);

  // Le plan suit les réponses tant que l'utilisateur ne l'a pas encore affiché ;
  // ensuite ses réglages manuels sont gardés.
  const lastP = useRef(p);
  useEffect(() => {
    if (step.key === 'plan') {
      planLocked.current = true;
      return;
    }
    if (planLocked.current || lastP.current === p) return;
    lastP.current = p;
    setPlan(buildPlan(p));
  }, [p, step.key]);

  const up = (patch: Partial<Profile>) => setP((prev) => ({ ...prev, ...patch }));
  const upN = (patch: Partial<Profile['nutrition']>) => setP((prev) => ({ ...prev, nutrition: { ...prev.nutrition, ...patch } }));

  const go = (delta: number) => setI((v) => Math.max(0, Math.min(steps.length - 1, v + delta)));

  const back = () => {
    if (idx === 0) {
      if (edit) router.back();
      else if (intro) router.replace('/intro');
      return;
    }
    // On ne revient pas sur l'écran de génération : il avance tout seul.
    const prev = steps[idx - 1]?.key === 'generation' ? 2 : 1;
    go(-prev);
  };

  const finish = (uid: string | null) => {
    const coach = welcomeCoach(p, questsFor(p, plan).length);
    completeOnboarding(p, plan, uid, coach);
    router.replace(paywallEnabled ? '/paywall?from=onboarding' : '/(tabs)');
  };

  const next = async () => {
    if (!check.ok) {
      setShowErr(true);
      return;
    }
    if (step.key === 'plan' && edit) {
      updateProfile(p);
      updatePlan(plan);
      router.back();
      return;
    }
    if (step.key === 'consent') up({ consent: { ...p.consent, date: new Date().toISOString() } });
    if (step.key === 'compte') {
      setBusy(true);
      const res = await sendEmailCode(p.email);
      setBusy(false);
      if (!res.ok) {
        setNotice(tr('Impossible d\'envoyer le code : {0}', res.error));
        return;
      }
      if (res.local) return finish(null);
    }
    if (step.key === 'code') {
      setBusy(true);
      const res = await verifyEmailCode(p.email, code);
      setBusy(false);
      if (!res.ok) {
        setNotice(tr('Ce code ne marche pas. Vérifie-le ou demande-en un nouveau.'));
        return;
      }
      return finish(res.userId);
    }
    go(1);
  };

  const ctaLabel: Partial<Record<StepKey, string>> = {
    welcome: tr('Commencer'),
    sante: tr('Connecter'),
    notifs: tr('Activer les notifications'),
    plan: edit ? tr('Enregistrer') : tr('Valider mon plan'),
    compte: isSupabaseConfigured ? tr('Recevoir mon code') : tr('Créer mon compte'),
    code: 'Vérifier',
  };

  const onCta = async () => {
    if (step.key === 'sante') {
      up({ healthConnect: 'oui' });
      return go(1);
    }
    if (step.key === 'notifs') {
      const granted = await enableReminders(edit ? 'settings' : 'onboarding');
      up({ notifications: granted });
      return go(1);
    }
    return next();
  };

  const secondary: Partial<Record<StepKey, { label: string; onPress: () => void }>> = {
    welcome: { label: tr('Voir avec un profil d\'exemple'), onPress: () => { setP(sampleProfile()); setI(stepsFor(sampleProfile(), { edit, needsCode: false, noWelcome: intro }).findIndex((s) => s.key === 'consent')); } },
    sante: { label: tr('Plus tard'), onPress: () => { up({ healthConnect: 'plus-tard' }); go(1); } },
    notifs: { label: tr('Plus tard'), onPress: () => { up({ notifications: false }); go(1); } },
    code: { label: 'Renvoyer le code', onPress: async () => { await sendEmailCode(p.email); setNotice(tr('Nouveau code envoyé.')); } },
  };

  const hideChrome = step.key === 'welcome' || step.key === 'generation';

  return (
    <View style={st.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Bandeau violet avec ses formes, puis la feuille blanche qui le recouvre. */}
        {!hideChrome ? (
          <View style={[st.band, { paddingTop: insets.top + space.sm }]}>
            <View pointerEvents="none" style={[st.blob, { left: -96, top: '38%', width: 150, height: 150, backgroundColor: pastel.coral, opacity: 0.5 }]} />
            <View pointerEvents="none" style={[st.blob, { right: -44, bottom: -40, width: 120, height: 120, backgroundColor: pastel.honey, opacity: 0.4 }]} />
            <View style={st.head}>
              <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={back} style={st.back}>
                <Glyph name="back" size={20} color={colors.onBrand} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <View style={st.progress}><View style={[st.progressFill, { width: `${Math.round((idx / (steps.length - 1)) * 100)}%` }]} /></View>
              </View>
            </View>
            {step.title ? (
              <Animated.View key={step.key} entering={slideIn()} style={st.bandText}>
                <Txt v="title" style={st.bandTitle} accessibilityRole="header">{step.title}</Txt>
                {step.subtitle ? <Txt v="small" style={st.bandSub}>{step.subtitle}</Txt> : null}
              </Animated.View>
            ) : null}
          </View>
        ) : null}

        <View style={[st.sheet, hideChrome && st.sheetFull, hideChrome && { paddingTop: insets.top }]}>
          <ScrollView ref={scroll} contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
            <Animated.View key={step.key} entering={slideIn()}>
              <StepBody
                k={step.key}
                p={p}
                plan={plan}
                setPlan={setPlan}
                up={up}
                upN={upN}
                setNotice={setNotice}
                code={code}
                setCode={setCode}
                birth={birth}
                setBirth={setBirth}
                onGenerated={() => go(1)}
              />
            </Animated.View>

            {showErr && errorText ? <Txt v="small" style={st.err}>{errorText}</Txt> : null}
            {notice ? <Txt v="small" style={st.notice}>{notice}</Txt> : null}
          </ScrollView>

          {step.key !== 'generation' && (
            <View style={[st.foot, { paddingBottom: insets.bottom + space.md }]}>
              <Button label={ctaLabel[step.key] ?? tr('Continuer')} onPress={onCta} disabled={!check.ok && !soft} loading={busy} />
              {secondary[step.key] ? <Button kind="link" label={secondary[step.key]!.label} onPress={secondary[step.key]!.onPress} /> : null}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

/* ---------------------------------------------------------------------------------------------- */

function StepBody(props: {
  k: StepKey;
  p: Profile;
  plan: Plan;
  setPlan: (p: Plan) => void;
  up: (patch: Partial<Profile>) => void;
  upN: (patch: Partial<Profile['nutrition']>) => void;
  setNotice: (m: string | null) => void;
  code: string;
  setCode: (v: string) => void;
  birth: BirthParts;
  setBirth: (v: BirthParts) => void;
  onGenerated: () => void;
}) {
  const { k, p, plan, setPlan, up, upN, setNotice, birth, setBirth } = props;
  const n = p.nutrition;
  const has = (g: GoalId) => p.goals.includes(g);

  switch (k) {
    case 'welcome':
      return (
        <View style={st.welcome}>
          <AppIcon size={84} />
          <View style={{ marginTop: 18 }}>
            <Wordmark height={36} />
          </View>
          <Txt v="title" style={{ marginTop: 24, alignSelf: 'stretch' }}>{tr('Bienvenue')}</Txt>
          <Txt v="body" style={{ color: colors.muted, marginTop: 8, alignSelf: 'stretch' }}>{tr('Des quêtes dans ta vraie vie. Chaque quête réussie te fait évoluer, de la chenille au papillon.')}</Txt>
          <View style={st.domainList}>
            {(Object.keys(domains) as DomainId[]).map((d) => (
              <View key={d} style={[st.domainCard, { backgroundColor: domainPastel[d] }]}>
                <Text style={st.domainName}>{domains[d].label}</Text>
                <Text style={st.domainHint}>{domains[d].hint}</Text>
                <View style={st.domainArt} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <QuestArt id={DOMAIN_ART[d]} height={88} />
                </View>
              </View>
            ))}
          </View>
        </View>
      );

    case 'prenom':
      return <Field label={tr('Prénom')} value={p.prenom} onChangeText={(v) => up({ prenom: v })} autoComplete="given-name" autoFocus maxLength={30} returnKeyType="next" />;

    case 'source':
      return (
        <ChoiceGroup>
          {SOURCES.map((s) => <Choice key={s} label={tr(s)} selected={p.source === s} onPress={() => up({ source: s })} />)}
        </ChoiceGroup>
      );

    case 'age':
      return (
        <BirthdateField
          value={birth}
          onChange={(v) => {
            setBirth(v);
            const r = checkBirthdate(v.day, v.month, v.year);
            up(r.ok ? { naissance: r.iso, age: r.age } : { naissance: null });
          }}
          labels={{ day: tr('Jour'), month: tr('Mois'), year: tr('Année') }}
          autoFocus
        />
      );

    case 'genre':
      return (
        <ChoiceGroup>
          {GENRES.map((g) => <Choice key={g} label={tr(g)} selected={p.genre === g} onPress={() => up({ genre: g })} />)}
        </ChoiceGroup>
      );

    case 'activite':
      return (
        <>
          <ChoiceGroup>
            {ACTIVITES.map((a) => (
              <Choice
                key={a}
                label={tr(a)}
                selected={p.activites.includes(a)}
                onPress={() => {
                  const r = toggle(p.activites, a, 2);
                  setNotice(r.blocked ? tr('Deux choix maximum.') : null);
                  up({ activites: r.list });
                }}
              />
            ))}
          </ChoiceGroup>
          <Field label={tr('Ton métier (facultatif)')} value={p.metier} onChangeText={(v) => up({ metier: v })} placeholder={tr('ex. infirmière, développeur')} maxLength={40} />
        </>
      );

    case 'ecole':
      return (
        <>
          <Field label={tr('Nom de ton école')} value={p.ecole} onChangeText={(v) => up({ ecole: v })} placeholder={tr('ex. Université Paris-Saclay')} maxLength={60} />
          <Txt v="label" style={{ marginTop: space.lg }}>{tr('Ton niveau')}</Txt>
          <ChoiceGroup>
            {NIVEAUX_ETUDES.map((x) => <Choice key={x} label={tr(x)} selected={p.niveauEtudes === x} onPress={() => up({ niveauEtudes: x })} />)}
          </ChoiceGroup>
        </>
      );

    case 'goals':
      return (
        <>
          {(Object.keys(domains) as DomainId[]).map((d) => (
            <View key={d}>
              <View style={st.goalHead}>
                <QuestArt id={DOMAIN_ART[d]} height={34} />
                <Txt v="label" style={{ fontFamily: fonts.semibold }}>{domains[d].label}</Txt>
              </View>
              <ChoiceGroup style={{ marginTop: 8 }}>
                {GOALS.filter((g) => g.domain === d).map((g) => (
                  <Choice
                    key={g.id}
                    label={g.label}
                    color={domains[d].color}
                    selected={has(g.id)}
                    onPress={() => {
                      const r = toggle(p.goals, g.id, MAX_GOALS);
                      setNotice(r.blocked ? tr('3 objectifs maximum pour commencer. Retires-en un pour changer.') : null);
                      up({ goals: r.list });
                    }}
                  />
                ))}
              </ChoiceGroup>
            </View>
          ))}
        </>
      );

    case 'salle':
      return (
        <>
          <ChoiceGroup>
            {ENSEIGNES.map((e) => (
              <Choice key={e} label={tr(e)} selected={p.salle.nom === e || p.salle.nom.startsWith(e + ' ')} onPress={() => up({ salle: { ...p.salle, nom: p.salle.nom.startsWith(e) ? '' : e } })} />
            ))}
          </ChoiceGroup>
          <Field label={tr('Ta salle, avec la ville')} value={p.salle.nom} onChangeText={(v) => up({ salle: { ...p.salle, nom: v } })} placeholder={tr('ex. Fitness Park Paris 13')} maxLength={60} />
          <View style={{ marginTop: space.lg }}>
            <Stepper label={tr('Séances par semaine')} value={p.salle.seances} display={tr('{0} séance{1}', p.salle.seances, p.salle.seances > 1 ? 's' : '')} min={1} max={7} step={1} onChange={(v) => up({ salle: { ...p.salle, seances: v } })} />
          </View>
          <Txt v="label" style={{ marginTop: space.lg }}>{tr('Ton niveau')}</Txt>
          <ChoiceGroup>
            {NIVEAUX_SPORT.map((x) => <Choice key={x} label={tr(x)} selected={p.salle.niveau === x} onPress={() => up({ salle: { ...p.salle, niveau: x } })} />)}
          </ChoiceGroup>
          <Txt v="label" style={{ marginTop: space.lg }}>{tr('Ton matériel')}</Txt>
          <ChoiceGroup>
            {MATERIEL.map((x) => <Choice key={x} label={tr(x)} selected={p.salle.materiel === x} onPress={() => up({ salle: { ...p.salle, materiel: x } })} />)}
          </ChoiceGroup>
        </>
      );

    case 'nutriMesures':
      return (
        <>
          <Field label={tr('Taille (cm)')} value={n.tailleCm == null ? '' : String(n.tailleCm)} onChangeText={(v) => upN({ tailleCm: num(v) })} keyboardType="decimal-pad" placeholder={tr('ex. 175')} maxLength={5} />
          <Field label={tr('Poids (kg)')} value={n.poidsKg == null ? '' : String(n.poidsKg)} onChangeText={(v) => upN({ poidsKg: num(v) })} keyboardType="decimal-pad" placeholder={tr('ex. 72,5')} maxLength={5} />
        </>
      );

    case 'nutriBut': {
      const w = n.poidsKg ?? 70;
      const cap = safeRythme(w, 1);
      return (
        <>
          <ChoiceGroup>
            <Choice label={tr('Perdre du poids')} selected={n.but === 'perdre'} onPress={() => upN({ but: 'perdre', rythmeKg: Math.min(0.5, cap) })} />
            <Choice label={tr('Garder mon poids')} selected={n.but === 'garder'} onPress={() => upN({ but: 'garder', poidsCibleKg: null })} />
            <Choice label={tr('Prendre du muscle')} selected={n.but === 'muscle'} onPress={() => upN({ but: 'muscle', rythmeKg: 0.25 })} />
          </ChoiceGroup>
          {n.but !== 'garder' && (
            <>
              <Field label={tr('Poids visé (kg)')} value={n.poidsCibleKg == null ? '' : String(n.poidsCibleKg)} onChangeText={(v) => upN({ poidsCibleKg: num(v) })} keyboardType="decimal-pad" placeholder={n.but === 'perdre' ? `ex. ${Math.round(w - 5)}` : `ex. ${Math.round(w + 3)}`} maxLength={5} />
              <View style={{ marginTop: space.lg }}>
                {n.but === 'perdre' ? (
                  <Stepper label={tr('Rythme')} hint={tr('Maximum {0} kg par semaine (1 % de ton poids)', String(cap).replace('.', ','))} value={n.rythmeKg} display={`${String(Math.min(n.rythmeKg, cap)).replace('.', ',')} kg/sem`} min={0.25} max={Math.max(0.25, cap)} step={0.25} onChange={(v) => upN({ rythmeKg: v })} />
                ) : (
                  <Stepper label={tr('Rythme')} hint={tr('Une prise lente limite la prise de gras')} value={n.rythmeKg} display={`${String(n.rythmeKg).replace('.', ',')} kg/sem`} min={0.1} max={0.25} step={0.05} onChange={(v) => upN({ rythmeKg: v })} />
                )}
              </View>
            </>
          )}
        </>
      );
    }

    case 'nutriRegime':
      return (
        <>
          <ChoiceGroup>
            {REGIMES.map((r) => <Choice key={r} label={tr(r)} selected={n.regime === r} onPress={() => upN({ regime: r })} />)}
          </ChoiceGroup>
          <Txt v="label" style={{ marginTop: space.xl }}>{tr('Allergies ou intolérances (facultatif)')}</Txt>
          <ChoiceGroup>
            {ALLERGIES.map((a) => <Choice key={a} label={tr(a)} selected={n.allergies.includes(a)} onPress={() => upN({ allergies: toggle(n.allergies, a).list })} />)}
          </ChoiceGroup>
        </>
      );

    case 'sommeil':
      return (
        <>
          <Stepper label={tr('Heure de lever')} value={p.sommeil.lever} display={fmtTime(p.sommeil.lever)} min={4 * 60} max={11 * 60} step={15} onChange={(v) => up({ sommeil: { ...p.sommeil, lever: v } })} />
          <Stepper label={tr('Sommeil visé')} value={p.sommeil.heures} display={fmtHours(p.sommeil.heures)} min={6} max={9.5} step={0.5} onChange={(v) => up({ sommeil: { ...p.sommeil, heures: v } })} />
          <Txt v="small" style={{ marginTop: space.md }}>{tr('Heure de coucher conseillée : {0}', fmtTime(buildPlan(p).coucher))}</Txt>
        </>
      );

    case 'apprendre':
      return (
        <>
          <Field label={tr('Tu veux apprendre quoi ?')} value={p.apprentissage.sujet} onChangeText={(v) => up({ apprentissage: { ...p.apprentissage, sujet: v } })} placeholder={tr('ex. Python, anglais, code de la route')} maxLength={40} />
          <View style={{ marginTop: space.lg }}>
            <Stepper label={tr('Temps par jour')} value={p.apprentissage.minutes} display={`${p.apprentissage.minutes} min`} min={10} max={90} step={5} onChange={(v) => up({ apprentissage: { ...p.apprentissage, minutes: v } })} />
          </View>
        </>
      );

    case 'liens':
      return (
        <>
          {has('famille') && <Stepper label={tr('Appeler un proche tous les')} value={p.liens.familleJours} display={`${p.liens.familleJours} jours`} min={2} max={14} step={1} onChange={(v) => up({ liens: { ...p.liens, familleJours: v } })} />}
          {has('amis') && <Stepper label={tr('Voir des amis')} hint={tr('par semaine')} value={p.liens.amisParSemaine} display={`${p.liens.amisParSemaine} fois`} min={1} max={5} step={1} onChange={(v) => up({ liens: { ...p.liens, amisParSemaine: v } })} />}
          {has('couple') && <Stepper label={tr('Moments à deux')} hint={tr('par semaine')} value={p.liens.coupleParSemaine} display={`${p.liens.coupleParSemaine} fois`} min={1} max={5} step={1} onChange={(v) => up({ liens: { ...p.liens, coupleParSemaine: v } })} />}
        </>
      );

    case 'fun':
      return (
        <>
          {has('sortir') && <Stepper label={tr('Nouveaux endroits')} hint={tr('par semaine')} value={p.fun.sortiesParSemaine} display={`${p.fun.sortiesParSemaine}`} min={1} max={5} step={1} onChange={(v) => up({ fun: { ...p.fun, sortiesParSemaine: v } })} />}
          {has('ecran') && <Stepper label={tr('Écran maximum')} hint={tr('par jour')} value={p.fun.ecranMaxH} display={fmtHours(p.fun.ecranMaxH)} min={1} max={6} step={0.5} onChange={(v) => up({ fun: { ...p.fun, ecranMaxH: v } })} />}
        </>
      );

    case 'moral':
      return (
        <ChoiceGroup>
          {FREQ_MORAL.map((f) => <Choice key={f} label={tr(f)} selected={p.moral.frequence === f} onPress={() => up({ moral: { frequence: f } })} />)}
        </ChoiceGroup>
      );

    case 'blocages':
      return (
        <ChoiceGroup>
          {BLOCAGES.map((b) => <Choice key={b} label={tr(b)} selected={p.blocages.includes(b)} onPress={() => up({ blocages: toggle(p.blocages, b).list })} />)}
        </ChoiceGroup>
      );

    case 'preuve':
      return <Proof />;

    case 'sante':
      return (
        <View style={{ paddingTop: space.xl }}>
          <Txt v="title">{Platform.OS === 'android' ? tr('Connecte Health Connect') : Platform.OS === 'ios' ? tr('Connecte Apple Santé') : tr('Connecte Apple Santé ou Health Connect')}</Txt>
          <Txt v="body" style={{ color: colors.muted, marginTop: 10 }}>{tr('Ton sommeil, tes pas et tes séances arrivent tout seuls dans Liberate. Moins de saisie, des quêtes plus justes.')}</Txt>
          <View style={{ marginTop: space.xl, gap: 10 }}>
            {['Sommeil de la nuit', 'Pas et calories dépensées', 'Séances enregistrées par ta montre'].map((x) => (
              <View key={x} style={st.bullet}>
                <Glyph name="check" size={18} color={colors.accent} />
                <Txt v="body">{x}</Txt>
              </View>
            ))}
          </View>
          <Txt v="small" style={{ marginTop: space.xl }}>{tr('Tu choisis exactement ce que Liberate peut lire. Tu peux retirer l’accès à tout moment.')}</Txt>
        </View>
      );

    case 'notifs':
      return (
        <View style={{ paddingTop: space.xl }}>
          <Txt v="title">{tr('Je te préviens au bon moment')}</Txt>
          <Txt v="body" style={{ color: colors.muted, marginTop: 10 }}>{tr('Pas de spam : trois rappels utiles au maximum par jour.')}</Txt>
          <View style={{ marginTop: space.xl, gap: 12 }}>
            {[
              ['Ta séance', 'au moment où tu peux vraiment y aller'],
              ['Ton coucher', '30 minutes avant, pour couper les écrans'],
              ['Ta série', 'quand elle est sur le point de se perdre'],
            ].map(([a, b]) => (
              <View key={a} style={st.notifCard}>
                <AppIcon size={36} />
                <View style={{ flex: 1 }}>
                  <Txt v="label">{a}</Txt>
                  <Txt v="small">{b}</Txt>
                </View>
              </View>
            ))}
          </View>
        </View>
      );

    case 'consent':
      return (
        <>
          <Checkbox checked={p.consent.cgu} onChange={(v) => up({ consent: { ...p.consent, cgu: v } })}>{tr('J’accepte les conditions d’utilisation et la politique de confidentialité.')}</Checkbox>
          <Checkbox checked={p.consent.sante} onChange={(v) => up({ consent: { ...p.consent, sante: v } })}>{tr('J’autorise Liberate à utiliser mes données de santé (poids, sommeil, humeur, alimentation) pour me coacher. Facultatif.')}</Checkbox>
          <Txt v="small" style={{ marginTop: space.lg }}>{tr('Sans cette autorisation, ces données restent uniquement sur ton téléphone. Elles ne sont jamais vendues ni utilisées pour de la publicité.')}</Txt>
        </>
      );

    case 'generation':
      return <Generating onDone={props.onGenerated} />;

    case 'plan':
      return <PlanView p={p} plan={plan} setPlan={setPlan} />;

    case 'compte':
      return (
        <>
          <Field label={tr('Mail')} value={p.email} onChangeText={(v) => up({ email: v })} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="toi@exemple.fr" />
          <Field label={tr('Téléphone (facultatif)')} value={p.tel} onChangeText={(v) => up({ tel: v })} keyboardType="phone-pad" autoComplete="tel" placeholder="06 12 34 56 78" />
          <Txt v="small" style={{ marginTop: space.md }}>{tr('Le téléphone sert seulement aux rappels par SMS si tu les actives.')}</Txt>
          {!isSupabaseConfigured && (
            <View style={st.devBanner}>
              <Txt v="caption" style={{ color: colors.accent }}>{tr('Aperçu : le compte est créé sur cet appareil. Il sera relié au serveur dès que Supabase est configuré.')}</Txt>
            </View>
          )}
        </>
      );

    case 'code':
      return (
        <Field label={tr('Code à 6 chiffres')} value={props.code} onChangeText={(v) => props.setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" autoFocus placeholder="123456" style={{ letterSpacing: 6, fontSize: 22 }} />
      );

    default:
      return null;
  }
}

/* ---------- Écrans particuliers ---------- */

function Proof() {
  return (
    <View style={{ paddingTop: space.xl }}>
      <Txt v="title">{tr('Les habitudes tiennent quand elles sont suivies')}</Txt>
      <Txt v="body" style={{ color: colors.muted, marginTop: 10 }}>{tr('Seul, la motivation monte puis retombe. Avec des quêtes, des rappels et des récompenses, elle se transforme en routine.')}</Txt>
      <View style={st.chart}>
        <Svg width="100%" height={180} viewBox="0 0 320 180" preserveAspectRatio="none">
          <Path d="M10 150 C60 145 90 120 130 100 C170 80 220 55 310 30" stroke={colors.accent} strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d="M10 150 C40 110 70 95 100 120 C130 145 160 150 200 135 C240 120 270 150 310 150" stroke="#B9B9C3" strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray="2 9" />
        </Svg>
        <View style={st.legend}>
          <View style={st.legendItem}><View style={[st.dot, { backgroundColor: colors.brand }]} /><Txt v="caption" style={{ color: colors.ink }}>{tr('Avec Liberate')}</Txt></View>
          <View style={st.legendItem}><View style={[st.dot, { backgroundColor: '#B9B9C3' }]} /><Txt v="caption">{tr('Seul')}</Txt></View>
        </View>
        <Txt v="caption" style={{ marginTop: 6 }}>{tr('Illustration, sans valeurs chiffrées.')}</Txt>
      </View>
    </View>
  );
}

function Generating({ onDone }: { onDone: () => void }) {
  const [t, setT] = useState(0);
  const lines = [tr('Calcul de tes besoins'), tr('Choix de tes premières quêtes'), tr('Réglage de tes rappels')];
  useEffect(() => {
    const id = setInterval(() => setT((v) => Math.min(1, v + 0.025)), 50);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (t >= 1) {
      const id = setTimeout(onDone, 350);
      return () => clearTimeout(id);
    }
  }, [t, onDone]);
  return (
    <View style={st.gen}>
      <AppIcon size={96} />
      <Txt v="title" style={{ marginTop: 28, textAlign: 'center' }}>{tr('On prépare ton plan')}</Txt>
      <Txt v="display" style={{ marginTop: 10, color: colors.accent }}>{Math.round(t * 100)} %</Txt>
      <View style={{ alignSelf: 'stretch', marginTop: 18 }}>
        <ProgressBar value={t} height={10} />
      </View>
      <View style={{ marginTop: 26, gap: 12, alignSelf: 'stretch' }}>
        {lines.map((l, k) => {
          const done = t > (k + 1) / (lines.length + 0.5);
          return (
            <View key={l} style={st.bullet}>
              <View style={[st.genDot, done && { backgroundColor: colors.brand, borderColor: colors.accent }]}>{done ? <Glyph name="check" size={12} color={colors.onBrand} /> : null}</View>
              <Txt v="body" style={{ color: done ? colors.ink : colors.muted }}>{l}</Txt>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function PlanView({ p, plan, setPlan }: { p: Profile; plan: Plan; setPlan: (p: Plan) => void }) {
  const has = (g: GoalId) => p.goals.includes(g);
  const set = (patch: Partial<Plan>) => setPlan({ ...plan, ...patch });
  const floor = kcalFloor(p.genre);
  return (
    <View style={{ paddingTop: space.lg }}>
      <Txt v="title">{p.prenom ? tr('{0}, ton plan est prêt', p.prenom) : tr('Ton plan est prêt')}</Txt>
      <Txt v="body" style={{ color: colors.muted, marginTop: 8 }}>{tr('Des cibles réalistes pour commencer. Tu peux les ajuster maintenant ou plus tard.')}</Txt>

      {has('nutri') && (
        <View style={st.planCard}>
          <Txt v="caption">{tr('Calories par jour')}</Txt>
          <Txt v="display" style={{ marginTop: 2 }}>{fmtNumber(plan.kcal)} <Txt v="body" style={{ color: colors.muted }}>kcal</Txt></Txt>
          <View style={st.macros}>
            {[
              ['Protéines', plan.proteinesG, domains.corps.color],
              ['Glucides', plan.glucidesG, domains.esprit.color],
              ['Lipides', plan.lipidesG, domains.fun.color],
            ].map(([l, v, c]) => (
              <View key={l as string} style={{ flex: 1 }}>
                <Txt v="caption">{l as string}</Txt>
                <Txt v="h3">{v as number} g</Txt>
                <View style={{ height: 4, borderRadius: 2, backgroundColor: c as string, marginTop: 4 }} />
              </View>
            ))}
          </View>
          <Stepper label={tr('Ajuster')} value={plan.kcal} display={`${fmtNumber(plan.kcal)} kcal`} min={floor} max={4500} step={50} onChange={(v) => set({ kcal: v, glucidesG: Math.max(0, Math.round((v - plan.proteinesG * 4 - plan.lipidesG * 9) / 4)) })} />
          {plan.kcalFloorApplied ? <Txt v="small" style={{ marginTop: 8 }}>{tr('On garde au moins {0} kcal par jour pour ta santé.', fmtNumber(floor))}</Txt> : null}
          {p.nutrition.but === 'perdre' && plan.rythmeKg > 0 ? <Txt v="small" style={{ marginTop: 8 }}>{tr('Rythme visé : {0} kg par semaine.', String(plan.rythmeKg).replace('.', ','))}</Txt> : null}
        </View>
      )}

      <View style={{ marginTop: space.lg }}>
        {has('salle') && <Stepper label={tr('Séances de salle')} hint={tr('par semaine')} value={plan.seances} display={`${plan.seances}`} min={1} max={7} step={1} onChange={(v) => set({ seances: v })} />}
        {has('sommeil') && (
          <Stepper
            label={tr('Sommeil')}
            hint={tr('Coucher conseillé : {0}', fmtTime(plan.coucher))}
            value={plan.sommeilH}
            display={fmtHours(plan.sommeilH)}
            min={6}
            max={9.5}
            step={0.5}
            onChange={(v) => set({ sommeilH: v, coucher: ((p.sommeil.lever - Math.round(v * 60) - 15) % 1440 + 1440) % 1440 })}
          />
        )}
        {has('apprendre') && <Stepper label={tr('Apprentissage')} hint={tr('par jour')} value={plan.apprendreMin} display={`${plan.apprendreMin} min`} min={10} max={90} step={5} onChange={(v) => set({ apprendreMin: v })} />}
        {has('nutri') && <Stepper label={tr('Eau')} hint={tr('par jour')} value={plan.eauMl} display={`${String(plan.eauMl / 1000).replace('.', ',')} L`} min={1000} max={4000} step={250} onChange={(v) => set({ eauMl: v })} />}
      </View>

      <Txt v="caption" style={{ marginTop: space.lg }}>{tr('Estimations à partir de formules reconnues. Elles ne remplacent pas l’avis d’un médecin ou d’un diététicien.')}</Txt>
    </View>
  );
}

const sampleProfile = (): Profile => ({
  ...emptyProfile(),
  prenom: tr('Sam'),
  source: 'TikTok',
  age: 27,
  naissance: '1999-03-14',
  genre: 'Homme',
  activites: ['Salarié·e', STUDENT],
  metier: tr('Conseiller clientèle'),
  ecole: tr('Université de Versailles'),
  niveauEtudes: tr('Licence'),
  goals: ['salle', 'nutri', 'sommeil'],
  salle: { nom: tr('Fitness Park Paris 13'), seances: 3, niveau: 'Intermédiaire', materiel: tr('Salle complète') },
  nutrition: { tailleCm: 178, poidsKg: 80, but: 'perdre', poidsCibleKg: 74, rythmeKg: 0.5, regime: tr('Classique'), allergies: [] },
  sommeil: { lever: 7 * 60, heures: 7.5 },
  blocages: [tr('La régularité')],
  healthConnect: 'plus-tard',
  notifications: false,
  email: 'sam@exemple.fr',
});

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.brand },
  band: { backgroundColor: colors.brand, paddingBottom: 52, overflow: 'hidden' },
  blob: { position: 'absolute', borderRadius: 999 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.lg },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  progress: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: colors.white },
  bandText: { paddingHorizontal: 40, paddingTop: space.xl, alignItems: 'center' },
  bandTitle: { color: colors.onBrand, textAlign: 'center', fontFamily: fonts.bold, fontSize: 27, lineHeight: 33 },
  bandSub: { color: colors.onBrand, opacity: 0.92, textAlign: 'center', marginTop: 6, fontSize: 15, lineHeight: 21 },
  sheet: { flex: 1, backgroundColor: colors.bg, borderTopLeftRadius: 36, borderTopRightRadius: 36, marginTop: -32, overflow: 'hidden' },
  sheetFull: { marginTop: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  body: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.xxl, flexGrow: 1 },
  foot: { paddingHorizontal: space.xl, paddingTop: space.sm, backgroundColor: colors.bg },
  err: { color: colors.danger, fontFamily: fonts.medium, marginTop: space.md },
  notice: { color: colors.accent, fontFamily: fonts.medium, marginTop: space.md },
  welcome: { alignItems: 'center', paddingTop: 20 },
  domainList: { alignSelf: 'stretch', marginTop: space.xl, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  domainCard: { width: '48.3%', height: 160, borderRadius: 26, padding: 14, overflow: 'hidden' },
  domainName: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, color: colors.onPastel },
  domainHint: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 17, color: colors.onPastelMuted, marginTop: 1 },
  domainArt: { position: 'absolute', right: 8, bottom: 6 },
  goalHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: space.lg },
  dot: { width: 10, height: 10, borderRadius: 5 },
  bullet: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  notifCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.bg, borderRadius: radius.lg, padding: 14 },
  chart: { marginTop: space.xl, backgroundColor: colors.bg, borderRadius: radius.xl, padding: space.lg },
  legend: { flexDirection: 'row', gap: 18, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gen: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  genDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  planCard: { marginTop: space.xl, backgroundColor: colors.bg, borderRadius: radius.xl, padding: space.lg },
  macros: { flexDirection: 'row', gap: 14, marginTop: 14, marginBottom: 6 },
  devBanner: { marginTop: space.lg, backgroundColor: colors.brandSoft, borderRadius: radius.md, padding: 12 },
});
