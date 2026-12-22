import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { GlassBg, glassHost } from '@/components/glass';
import { Button, Stepper } from '@/components/ui';
import { success, tap } from '@/lib/device';
import { DETOX_DAYS, detoxDay, detoxHeld, detoxOver, detoxSaved, fmtLife } from '@/lib/life';
import { localDay } from '@/lib/progression';
import { shareOnWhatsApp } from '@/lib/whatsapp';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { tr } from '@/i18n/tr';

const WHERE = Platform.OS === 'android' ? tr('Sur Android : Paramètres, puis Bien-être numérique.') : tr('Sur iPhone : Réglages, puis Temps d’écran, « Voir toute l’activité ».');

/**
 * Défi 14 jours : un avant, un après, et entre les deux une seule question par jour. Le chiffre vient du téléphone de
 * la personne, elle le recopie : Liberate ne lit pas son temps d'écran. Un jour raté n'annule rien.
 */
export default function Defi() {
  const detox = useApp((s) => s.detox);
  const start = useApp((s) => s.startDetox);
  const note = useApp((s) => s.noteDetox);
  const finish = useApp((s) => s.finishDetox);
  const clear = useApp((s) => s.clearDetox);
  const [before, setBefore] = useState(300);
  const [after, setAfter] = useState<number | null>(null);
  const today = localDay();
  const over = !!detox && detoxOver(detox, today);
  const day = detox ? Math.min(DETOX_DAYS, detoxDay(detox, today)) : 0;
  const held = detox ? detoxHeld(detox) : 0;
  const answer = detox?.days[today];

  return (
    <SafeAreaView style={st.safe} edges={['top', 'bottom']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Retour')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={[st.round, glassHost]}>
          <GlassBg />
          <Glyph name="back" size={22} />
        </Pressable>
        <Text accessibilityRole="header" style={st.title}>{tr('Défi 14 jours')}</Text>
      </View>

      <ScrollView contentContainerStyle={st.body}>
        {!detox ? (
          <>
            <Text style={st.big}>{tr('Récupère du temps en deux semaines')}</Text>
            <Text style={st.text}>{tr('Dans une étude de 2025, 467 personnes ont coupé l’internet mobile pendant deux semaines : 9 sur 10 se sont senties mieux ou plus attentives. Ici, tu choisis toi-même ce que tu coupes.')}</Text>
            <View style={st.card}>
              <Step n={1} title={tr('Note ton temps d’écran actuel')} text={WHERE} />
              <Stepper label={tr('Moyenne par jour')} value={before} display={fmtLife(before)} min={30} max={960} step={15} onChange={setBefore} />
              <Step n={2} title={tr('Limite une ou deux applis')} text={tr('Celles qui te prennent le plus de temps. Mets-leur une limite au même endroit, dans les réglages du téléphone.')} />
              <Step n={3} title={tr('Réponds à une question par jour')} text={tr('Journée tenue ou pas. Un jour raté n’annule rien, on continue le lendemain.')} />
            </View>
          </>
        ) : detox.after != null ? (
          <>
            <Text style={st.big}>
              {detoxSaved(detox) > 0 ? tr('Tu as récupéré {0} par semaine', fmtLife(detoxSaved(detox) * 7)) : tr('Te voilà au bout des 14 jours')}
            </Text>
            <View style={st.row}>
              <Stat label={tr('Avant')} value={fmtLife(detox.before)} />
              <Stat label={tr('Après')} value={fmtLife(detox.after)} main />
            </View>
            <Text style={st.text}>
              {detoxSaved(detox) > 0
                ? tr('{0} journées tenues sur {1}. Garde la limite qui t’a le plus aidé.', held, DETOX_DAYS)
                : tr('Ton temps d’écran n’a pas baissé cette fois, et c’est une information utile : essaie de limiter une autre appli, ou une autre heure de la journée.')}
            </Text>
            {detoxSaved(detox) > 0 ? (
              <Button label={tr('Envoyer par WhatsApp')} onPress={() => void shareOnWhatsApp(tr('J’ai repris {0} par semaine à mon téléphone en 14 jours, avec Liberate. Tu essaies ?', fmtLife(detoxSaved(detox) * 7)))} />
            ) : null}
            <Button kind="secondary" label={tr('Recommencer un défi')} onPress={clear} />
          </>
        ) : over ? (
          <>
            <Text style={st.big}>{tr('Les 14 jours sont passés')}</Text>
            <Text style={st.text}>{tr('Regarde ta moyenne de la semaine, au même endroit que la première fois.')} {WHERE}</Text>
            <View style={st.card}>
              <Stepper label={tr('Moyenne par jour')} hint={tr('Au départ : {0}', fmtLife(detox.before))} value={after ?? detox.before} display={fmtLife(after ?? detox.before)} min={0} max={960} step={15} onChange={setAfter} />
            </View>
            <Button label={tr('Voir mon avant / après')} onPress={() => (success(), finish(after ?? detox.before))} />
          </>
        ) : (
          <>
            <Text style={st.big}>{tr('Jour {0} sur {1}', day, DETOX_DAYS)}</Text>
            <View style={st.dots} accessibilityLabel={tr('{0} journées tenues sur {1}', held, DETOX_DAYS)}>
              {Array.from({ length: DETOX_DAYS }, (_, i) => {
                const v = Object.entries(detox.days).find(([d]) => detoxDay(detox, d) === i + 1)?.[1];
                return (
                  <View key={i} style={[st.dot, i + 1 === day && st.dotToday, v === true && st.dotOn]}>
                    {v === true ? <Glyph name="check" size={16} color={colors.white} strokeWidth={3} /> : <Text style={st.dotText}>{i + 1}</Text>}
                  </View>
                );
              })}
            </View>
            <View style={st.card}>
              <Text style={st.h}>{tr('Ta limite a tenu aujourd’hui ?')}</Text>
              {answer == null ? null : <Text style={st.text} accessibilityLiveRegion="polite">{answer ? tr('Bien joué. Rendez-vous demain.') : tr('Merci d’être honnête. Demain est un nouveau jour.')}</Text>}
              <View style={st.row}>
                <Pick label={tr('Oui')} on={answer === true} onPress={() => (tap(), note(true))} />
                <Pick label={tr('Pas aujourd’hui')} on={answer === false} onPress={() => (tap(), note(false))} />
              </View>
            </View>
            <Text style={st.text}>{tr('Au départ, tu étais à {0} par jour. On refait le point le jour 15.', fmtLife(detox.before))}</Text>
            <Button kind="link" label={tr('Arrêter le défi')} onPress={clear} />
          </>
        )}
      </ScrollView>
      {!detox ? (
        <View style={st.foot}>
          <Button label={tr('Commencer')} onPress={() => (success(), start(before))} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function Step({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <View style={st.step}>
      <View style={st.num}><Text style={st.numText}>{n}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={st.h}>{title}</Text>
        <Text style={st.text}>{text}</Text>
      </View>
    </View>
  );
}

function Stat({ label, value, main }: { label: string; value: string; main?: boolean }) {
  return (
    <View style={[st.stat, main && { backgroundColor: colors.dark }]}>
      <Text style={[st.text, main && { color: 'rgba(255,255,255,0.85)' }]}>{label}</Text>
      <Text style={[st.statValue, main && { color: colors.white }]}>{value}</Text>
      <Text style={[st.text, main && { color: 'rgba(255,255,255,0.85)' }]}>{tr('par jour')}</Text>
    </View>
  );
}

function Pick({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[st.pick, on && { backgroundColor: colors.dark }]}>
      <Text style={[st.pickText, on && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.xl, paddingVertical: 8 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, color: colors.ink },
  body: { paddingHorizontal: space.xl, paddingTop: 8, paddingBottom: 32, gap: 16 },
  big: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: colors.ink },
  h: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.ink },
  text: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.muted },
  card: { backgroundColor: colors.surface, borderRadius: 28, padding: 18, gap: 16 },
  step: { flexDirection: 'row', gap: 12 },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  row: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: 28, padding: 18 },
  statValue: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 38, color: colors.ink },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, columnGap: 6 },
  dot: { width: '12%', aspectRatio: 1, borderRadius: 999, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dotToday: { borderWidth: 2, borderColor: colors.accent },
  dotOn: { backgroundColor: colors.dark, borderColor: colors.dark },
  dotText: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
  pick: { flex: 1, minHeight: 52, borderRadius: 999, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center' },
  pickText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  foot: { paddingHorizontal: space.xl, paddingVertical: 8 },
});
