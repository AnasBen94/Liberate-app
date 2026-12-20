import { router, type Href } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Glyph } from '@/components/brand';
import { PressableScale } from '@/components/motion';
import { MyPic } from '@/components/profilePic';
import { Row, Section } from '@/components/settings';
import { Txt } from '@/components/ui';
import { tap } from '@/lib/device';
import { titleFor } from '@/lib/identity';
import { stageName } from '@/lib/progression';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';
import { tr } from '@/i18n/tr';

/**
 * « Mon espace » : s'ouvre en touchant la photo ou le prénom en haut de l'accueil (et des autres onglets).
 * Tout ce qui concerne la personne au même endroit : son profil, la personnalisation, les paramètres.
 */
export default function MonEspace() {
  const p = useApp((s) => s.profile);
  const level = useApp((s) => s.level);
  // Ferme la feuille, puis ouvre l'écran demandé.
  const go = (to: Href) => {
    tap();
    router.back();
    setTimeout(() => router.push(to), 250);
  };

  return (
    <ScrollView contentContainerStyle={st.body}>
      <View style={st.grab} />
      <PressableScale scaleTo={0.98} accessibilityRole="button" accessibilityLabel={tr('Voir mon profil')} onPress={() => go('/(tabs)/profil')} style={st.me}>
        <MyPic size={64} badge />
        <View style={{ flex: 1 }}>
          <Txt v="h3" numberOfLines={1}>{p.prenom || tr('Toi')}</Txt>
          <Txt v="small" style={{ color: colors.brand, fontFamily: fonts.semibold }} numberOfLines={1}>{titleFor(p.title, level)}</Txt>
          <Txt v="small">{tr('Niveau {0} · {1}', level, stageName(level))}</Txt>
        </View>
        <View style={st.see}>
          <Txt v="small" style={{ color: colors.ink, fontFamily: fonts.semibold }}>{tr('Mon profil')}</Txt>
          <Glyph name="next" size={18} color={colors.ink} />
        </View>
      </PressableScale>

      <Section title={tr('Personnaliser')}>
        <Row icon="camera" label={tr('Photo et style')} sub={tr('Ta photo, ta couleur et ton titre')} onPress={() => go('/photo')} />
        <Row icon="target" label={tr('Objectifs et réponses')} sub={tr('Change tes objectifs, ton rythme, tes cibles')} onPress={() => go('/edit-profile')} last />
      </Section>

      <Section title={tr('Paramètres')}>
        <Row icon="bell" label={tr('Rappels')} sub={tr('L\'heure et le type de tes rappels')} onPress={() => go('/rappels')} />
        <Row icon="link" label={tr('Connexions')} sub={tr('Agenda, Santé, Ne pas déranger')} onPress={() => go('/connexions')} />
        <Row icon="settings" label={tr('Réglages')} sub={tr('Amis, mode focus, confidentialité, compte')} onPress={() => go('/reglages')} last />
      </Section>

      <Section title={tr('Aide')}>
        <Row icon="compass" label={tr('Revoir la visite guidée')} sub={tr('Tout ce que fait l\'appli, écran par écran.')} onPress={() => go('/guide')} last />
      </Section>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  body: { paddingHorizontal: space.lg, paddingBottom: 40, backgroundColor: colors.bg },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.line, marginTop: 10, marginBottom: space.lg },
  me: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.white, borderRadius: 24, padding: 14 },
  see: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44 },
});
