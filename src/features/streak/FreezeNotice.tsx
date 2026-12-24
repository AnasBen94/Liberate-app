import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Glyph } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { itemEnter } from '@/features/welcome/kit';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';
import { tr } from '@/i18n/tr';

/** « Un gel a protégé ta série » : affiché le jour où un gel a servi, jusqu'à ce qu'on le ferme. */
export function FreezeNotice() {
  const use = useApp((s) => s.lastFreezeUse);
  const day = useApp((s) => s.day);
  const left = useApp((s) => s.freezes);
  const dismiss = useApp((s) => s.dismissFreezeNotice);
  if (!use || use.day !== day) return null;
  return (
    <Animated.View entering={itemEnter(1)} style={st.card} accessibilityLiveRegion="polite">
      <View style={st.icon}>
        <Glyph name="snowflake" size={20} color={colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={st.title}>
          {use.count > 1 ? tr('{0} gels ont protégé ta série', use.count) : tr('Un gel a protégé ta série')}
        </Text>
        <Text style={st.text}>{tr('{0} jours, toujours en vie. {1}', use.streak, left > 0 ? tr('Il te reste {0} gel{1}.', left, left > 1 ? 's' : '') : tr('Un nouveau gel arrive lundi.'))}</Text>
      </View>
      <PressableScale accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={dismiss} style={st.close}>
        <Glyph name="close" size={18} color={colors.ink} />
      </PressableScale>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 24, padding: 14, marginTop: 14 },
  icon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
