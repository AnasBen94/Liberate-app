import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Glyph } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { useI18n } from '@/i18n/useI18n';
import type { Quest } from '@/lib/types';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

import { questTitle, withName } from './content';
import { itemEnter } from './kit';

/**
 * Arrivée sur l'accueil après le premier lancement : un mot de bienvenue et la première action à faire.
 * Disparaît dès que la personne valide une quête ou touche « Compris ».
 */
export function HomeWelcome({ first, onGo }: { first: Quest | undefined; onGo: () => void }) {
  const { t, lang } = useI18n();
  const seen = useApp((s) => s.firstRun.homeWelcomeSeen);
  const prenom = useApp((s) => s.profile.prenom);
  const setFirstRun = useApp((s) => s.setFirstRun);
  if (seen || !first) return null;
  const title = prenom.trim() ? withName(t('homeWelcomeName'), prenom) : t('homeWelcome');
  return (
    <Animated.View entering={itemEnter(2)} style={st.card} accessibilityLiveRegion="polite">
      <View style={st.icon}>
        <Glyph name="spark" size={20} color={colors.onBrand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" style={st.title}>{title}</Text>
        <Text style={st.text}>{t('homeFirst', { quest: questTitle(first, lang) })}</Text>
        <PressableScale
          scaleTo={0.97}
          accessibilityRole="button"
          onPress={() => {
            setFirstRun({ homeWelcomeSeen: true });
            onGo();
          }}
          style={st.btn}
        >
          <Text style={st.btnText}>{t('gotIt')}</Text>
          <Glyph name="arrow" size={16} color={colors.onBrand} />
        </PressableScale>
      </View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  card: { flexDirection: 'row', gap: 14, backgroundColor: colors.surface, borderRadius: 28, padding: 18, marginTop: 18, borderWidth: 2, borderColor: colors.brandSoft },
  icon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: colors.ink },
  text: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.muted, marginTop: 4 },
  btn: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 18, borderRadius: 16, backgroundColor: colors.dark, marginTop: 12 },
  btnText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.onBrand },
});
