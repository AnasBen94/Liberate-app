import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Glyph } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { tap, warn } from '@/lib/device';
import { SURVEY_PARTS, type SurveyAnswers, type SurveyPart } from '@/lib/survey';
import { colors, fonts } from '@/theme';
import { tr } from '@/i18n/tr';

import { Footer, PrimaryButton, StepTitle, itemEnter, selectEnter } from './kit';

/**
 * Une partie du questionnaire (santé, social ou focus), en mini-volets : une question par écran,
 * avec la progression de la partie en haut. Un choix unique passe tout seul au volet suivant ;
 * pour un choix multiple, on valide avec « Suivant ». Tout est facultatif.
 *
 * `sub` (volet affiché) est tenu par le parent, pour que le bouton retour de l'en-tête
 * revienne d'abord au volet précédent.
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
  const conf = SURVEY_PARTS.find((p) => p.id === part)!;
  const q = conf.questions[Math.min(sub, conf.questions.length - 1)];
  const value = answers[q.id] ?? [];
  const lastQ = sub >= conf.questions.length - 1;
  const [maxHit, setMaxHit] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const next = () => (lastQ ? onDone() : onSub(sub + 1));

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
    // Choix unique : on laisse voir la coche un instant, puis volet suivant.
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(next, 350);
  };

  return (
    <>
      <ScrollView contentContainerStyle={st.body}>
        <View style={st.partRow}>
          <Text style={st.kicker}>{conf.kicker}</Text>
          <View style={st.minis} accessibilityLabel={tr('Question {0} sur {1}', sub + 1, conf.questions.length)}>
            {conf.questions.map((x, k) => (
              <View key={x.id} style={[st.mini, k <= sub && st.miniOn]} />
            ))}
          </View>
        </View>
        {sub === 0 ? (
          <Animated.View entering={itemEnter(0)} style={{ marginBottom: 18 }}>
            <StepTitle title={conf.title} text={conf.text} />
          </Animated.View>
        ) : null}
        <Animated.View key={q.id} entering={itemEnter(1)}>
          <Text style={st.question} accessibilityRole="header">{q.title}</Text>
          {q.multi ? <Text style={st.help}>{tr('Jusqu\'à {0} réponses', q.max ?? 3)}</Text> : null}
        </Animated.View>
        <View style={st.options}>
          {q.options.map((o, i) => {
            const on = value.includes(o.id);
            return (
              <Animated.View key={o.id} entering={itemEnter(i + 2)}>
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
                        <Glyph name="check" size={14} color={colors.white} strokeWidth={3} />
                      </Animated.View>
                    ) : null}
                  </View>
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>
      <Footer>
        {maxHit ? (
          <Text style={st.hint} accessibilityLiveRegion="polite">
            {tr('Jusqu\'à {0} réponses', q.max ?? 3)}
          </Text>
        ) : null}
        <PrimaryButton label={value.length ? tr('Suivant') : tr('Passer cette question')} tone={value.length ? 'dark' : 'light'} onPress={() => { tap(); next(); }} />
      </Footer>
    </>
  );
}

const st = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  partRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  kicker: { fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.brand },
  minis: { flexDirection: 'row', gap: 5 },
  mini: { width: 18, height: 6, borderRadius: 3, backgroundColor: colors.line },
  miniOn: { backgroundColor: colors.brand },
  question: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, color: colors.ink },
  help: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, marginTop: 4 },
  options: { gap: 10, marginTop: 18 },
  option: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 20, borderWidth: 2, borderColor: colors.white, paddingHorizontal: 18 },
  optionOn: { borderColor: colors.dark, backgroundColor: colors.brandSoft },
  optionText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  box: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  markOn: { backgroundColor: colors.dark, borderColor: colors.dark },
  hint: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink, textAlign: 'center', marginBottom: 8 },
});
