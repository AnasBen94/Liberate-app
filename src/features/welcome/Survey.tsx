import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Glyph } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { tap, warn } from '@/lib/device';
import { SURVEY_PARTS, partFlow, voletsKey, type SurveyAnswers, type SurveyPart } from '@/lib/survey';
import { colors, fonts } from '@/theme';
import { tr } from '@/i18n/tr';

import { Footer, PrimaryButton, StepTitle, itemEnter, selectEnter } from './kit';

/**
 * Une partie du questionnaire (Santé, Social ou Focus).
 * Volet 0 : on choisit les mini-volets qui nous concernent (Santé : sommeil, alimentation, activité…).
 * Ensuite : les questions de ces volets, une par écran, avec le nom du volet et sa progression en haut.
 * Un choix unique passe tout seul à la question suivante ; un choix multiple se valide avec « Suivant ».
 *
 * `sub` (0 = choix des volets, puis 1, 2… = questions) est tenu par le parent, pour que le bouton
 * retour de l'en-tête revienne d'abord à l'écran précédent de la partie.
 */
export function SurveyStep({
  part,
  sub,
  answers,
  onChange,
  onSub,
  onDone,
}: {
  part: SurveyPart;
  sub: number;
  answers: SurveyAnswers;
  onChange: (a: SurveyAnswers) => void;
  onSub: (i: number) => void;
  onDone: () => void;
}) {
  if (sub === 0 || !partFlow(part, answers).length) return <VoletPicker part={part} answers={answers} onChange={onChange} onStart={() => (partFlow(part, answers).length ? onSub(1) : onDone())} />;
  return <Question part={part} sub={sub} answers={answers} onChange={onChange} onSub={onSub} onDone={onDone} />;
}

function VoletPicker({ part, answers, onChange, onStart }: { part: SurveyPart; answers: SurveyAnswers; onChange: (a: SurveyAnswers) => void; onStart: () => void }) {
  const conf = SURVEY_PARTS.find((p) => p.id === part)!;
  const key = voletsKey(part);
  const chosen = answers[key] ?? [];
  const count = partFlow(part, answers).length;
  const toggle = (id: string) => {
    tap();
    onChange({ ...answers, [key]: chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id] });
  };
  return (
    <>
      <ScrollView contentContainerStyle={st.body}>
        <Text style={st.kicker}>{conf.kicker}</Text>
        <Animated.View entering={itemEnter(0)} style={{ marginTop: 6 }}>
          <StepTitle title={conf.title} text={conf.text} />
        </Animated.View>
        <View style={st.grid}>
          {conf.volets.map((v, i) => {
            const on = chosen.includes(v.id);
            return (
              <Animated.View key={v.id} entering={itemEnter(i + 1)} style={st.cell}>
                <PressableScale
                  haptic={false}
                  scaleTo={0.97}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={v.label}
                  onPress={() => toggle(v.id)}
                  style={[st.volet, on && { backgroundColor: v.tint, borderColor: colors.accent }]}
                >
                  <View style={[st.voletIcon, { backgroundColor: on ? colors.onBrand : v.tint }]}>
                    <Glyph name={v.icon} size={22} color={colors.onPastel} />
                  </View>
                  <Text style={[st.voletText, on && { color: colors.onPastel }]} numberOfLines={2}>{v.label}</Text>
                  <Text style={[st.voletSub, on && { color: colors.onPastelMuted }]}>{tr('{0} question{1}', v.questions.length, v.questions.length > 1 ? 's' : '')}</Text>
                  {on ? (
                    <Animated.View entering={selectEnter} style={st.voletCheck}>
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
        <PrimaryButton
          label={count ? tr('Commencer · {0} question{1}', count, count > 1 ? 's' : '') : tr('Passer cette partie')}
          tone={count ? 'dark' : 'light'}
          onPress={() => {
            tap();
            onStart();
          }}
        />
      </Footer>
    </>
  );
}

function Question({ part, sub, answers, onChange, onSub, onDone }: { part: SurveyPart; sub: number; answers: SurveyAnswers; onChange: (a: SurveyAnswers) => void; onSub: (i: number) => void; onDone: () => void }) {
  const conf = SURVEY_PARTS.find((p) => p.id === part)!;
  const flow = partFlow(part, answers);
  const i = Math.min(sub, flow.length) - 1;
  const { volet, q } = flow[Math.max(0, i)];
  const inVolet = flow.filter((f) => f.volet.id === volet.id);
  const k = inVolet.findIndex((f) => f.q.id === q.id);
  const value = answers[q.id] ?? [];
  const last = i >= flow.length - 1;
  const [maxHit, setMaxHit] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const next = () => (last ? onDone() : onSub(sub + 1));

  const pick = (id: string) => {
    if (q.multi) {
      if (value.includes(id)) {
        tap();
        onChange({ ...answers, [q.id]: value.filter((x) => x !== id) });
      } else if (value.length >= (q.max ?? 99)) {
        warn();
        setMaxHit(true);
      } else {
        tap();
        setMaxHit(false);
        onChange({ ...answers, [q.id]: [...value, id] });
      }
      return;
    }
    tap();
    onChange({ ...answers, [q.id]: [id] });
    // Choix unique : on laisse voir la coche un instant, puis question suivante.
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(next, 350);
  };

  return (
    <>
      <ScrollView contentContainerStyle={st.body}>
        <View style={st.partRow}>
          <View style={[st.voletTag, { backgroundColor: volet.tint }]}>
            <Glyph name={volet.icon} size={16} color={colors.ink} />
            <Text style={st.voletTagText}>{conf.kicker} · {volet.label}</Text>
          </View>
          <View style={st.minis} accessibilityLabel={tr('Question {0} sur {1}', k + 1, inVolet.length)}>
            {inVolet.map((f, j) => (
              <View key={f.q.id} style={[st.mini, j <= k && st.miniOn]} />
            ))}
          </View>
        </View>
        <Animated.View key={q.id} entering={itemEnter(0)}>
          <Text style={st.question} accessibilityRole="header">{q.title}</Text>
          {q.multi ? <Text style={st.help}>{tr('Jusqu\'à {0} réponses', q.max ?? 3)}</Text> : null}
        </Animated.View>
        <View style={st.options}>
          {q.options.map((o, n) => {
            const on = value.includes(o.id);
            return (
              <Animated.View key={`${q.id}-${o.id}`} entering={itemEnter(n + 1)}>
                <PressableScale
                  haptic={false}
                  scaleTo={0.98}
                  accessibilityRole={q.multi ? 'checkbox' : 'radio'}
                  accessibilityState={{ checked: on }}
                  onPress={() => pick(o.id)}
                  style={[st.option, on && st.optionOn]}
                >
                  <Text style={st.optionText}>{o.label}</Text>
                  <View style={[q.multi ? st.box : st.radio, on && st.markOn]}>
                    {on ? (
                      <Animated.View entering={selectEnter}>
                        <Glyph name="check" size={14} color={colors.onBrand} strokeWidth={3} />
                      </Animated.View>
                    ) : null}
                  </View>
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>
        <Text style={st.count}>{tr('{0} sur {1} dans {2}', i + 1, flow.length, conf.kicker)}</Text>
      </ScrollView>
      <Footer>
        {maxHit ? (
          <Text style={st.hint} accessibilityLiveRegion="polite">
            {tr('Jusqu\'à {0} réponses', q.max ?? 3)}
          </Text>
        ) : null}
        <PrimaryButton
          label={value.length ? tr('Suivant') : tr('Passer cette question')}
          tone={value.length ? 'dark' : 'light'}
          onPress={() => {
            tap();
            next();
          }}
        />
      </Footer>
    </>
  );
}

const st = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  kicker: { fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.accent },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 20, marginHorizontal: -6 },
  cell: { width: '50%', padding: 6 },
  volet: { minHeight: 120, borderRadius: 24, borderWidth: 2, borderColor: colors.surface, backgroundColor: colors.surface, padding: 14 },
  voletIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  voletText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21, color: colors.ink, marginTop: 12 },
  voletSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 2 },
  voletCheck: { position: 'absolute', top: 12, end: 12, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  partRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 10 },
  voletTag: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, flexShrink: 1 },
  voletTagText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  minis: { flexDirection: 'row', gap: 5 },
  mini: { width: 18, height: 6, borderRadius: 3, backgroundColor: colors.line },
  miniOn: { backgroundColor: colors.brand },
  question: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, color: colors.ink },
  help: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, marginTop: 4 },
  options: { gap: 10, marginTop: 18 },
  option: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 20, borderWidth: 2, borderColor: colors.surface, paddingHorizontal: 18 },
  optionOn: { borderColor: colors.accent, backgroundColor: colors.brandSoft },
  optionText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  box: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  markOn: { backgroundColor: colors.dark, borderColor: colors.accent },
  count: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 18 },
  hint: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink, textAlign: 'center', marginBottom: 8 },
});
