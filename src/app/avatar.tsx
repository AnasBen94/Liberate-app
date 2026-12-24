import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import atelierPage from '@/assets/avatar/atelier.html';
import { Glyph } from '@/components/brand';
import { Txt } from '@/components/ui';
import { canScan, scanFace } from '@/features/profile/avatarScan';
import { deleteLocalPhoto, openPhoneSettings, uploadProfilePhoto } from '@/features/profile/photo';
import { tr } from '@/i18n/tr';
import { track } from '@/lib/analytics';
import { ATELIER_SKIN } from '@/lib/atelierSkin';
import { success, tap, warn } from '@/lib/device';
import { colorAt, photoErrorText, scanErrorText } from '@/lib/identity';
import { ATELIER_MAX } from '@/lib/memoji';
import { isPortrait, portraitSettings } from '@/lib/portraits';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';

type Msg = { type: 'ready' } | { type: 'avatar'; jpeg: string; settings: string } | { type: 'error'; message: string };

/**
 * Mon avatar : l'Atelier d'Anas (visage, regard, nez, bouche, cheveux, pilosité, expressions, accessoires, tenues),
 * embarqué dans l'appli et utilisable hors ligne. « Utiliser cet avatar » renvoie une image de 512 px sur la
 * couleur de profil et les réglages (pour retoucher plus tard). L'image est vérifiée par le serveur comme une
 * photo avant d'être montrée aux amis ; elle a son propre emplacement, la photo n'est pas effacée.
 *
 * « Un avatar qui me ressemble » (`/avatar?scan=1`) : un selfie donne une à trois propositions de réglages, chargées
 * dans l'atelier. On peut ensuite tout retoucher. Le selfie n'est gardé ni sur le téléphone ni sur le serveur.
 */
export default function AvatarAtelier() {
  // On part de l'avatar affiché : l'avatar 3D choisi, sinon celui déjà fait dans l'Atelier.
  const atelier = useApp((s) => (isPortrait(s.profile.portrait) ? portraitSettings(s.profile.portrait) : s.profile.atelier));
  const oldImage = useApp((s) => s.profile.avatarImage);
  const color = useApp((s) => s.profile.color);
  const userId = useApp((s) => s.userId);
  const updateIdentity = useApp((s) => s.updateIdentity);
  const web = useRef<InstanceType<typeof WebView>>(null);
  const [page, setPage] = useState<{ uri: string; dir: string } | null>(null);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { scan: scanParam } = useLocalSearchParams<{ scan?: string }>();
  const [intro, setIntro] = useState(scanParam === '1');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [proposals, setProposals] = useState<string[]>([]);
  const [scarf, setScarf] = useState(false);
  const [pick, setPick] = useState(0);
  const account = canScan(userId);

  // La page (environ 9 Mo d'images) est copiée une fois dans le cache de l'appli, puis ouverte de là.
  useEffect(() => {
    let alive = true;
    Asset.fromModule(atelierPage)
      .downloadAsync()
      .then((a) => {
        const uri = a.localUri ?? a.uri;
        if (alive) setPage({ uri, dir: uri.slice(0, uri.lastIndexOf('/') + 1) });
      })
      .catch(() => alive && setError(tr('L’atelier n’a pas pu s’ouvrir. Réessaie.')));
    return () => {
      alive = false;
    };
  }, []);

  const load = (settings: string) => web.current?.injectJavaScript(`window.liberateLoad(${JSON.stringify(settings)});true;`);

  const scan = async (from: 'camera' | 'library') => {
    tap();
    setScanError(null);
    const res = await scanFace(from, () => setScanning(true));
    setScanning(false);
    if (!res.ok) {
      if (res.reason === 'canceled') return;
      warn();
      setScanError(res.reason);
      track('avatar_scan', { result: res.reason });
      return;
    }
    setProposals(res.proposals);
    setScarf(res.scarf);
    setPick(0);
    setIntro(false);
    // Si l'atelier n'est pas encore prêt, la proposition est chargée à son ouverture (message « ready »).
    if (ready) load(res.proposals[0]);
    success();
    track('avatar_scan', { result: 'ok', n: res.proposals.length });
  };

  const onMessage = async (e: WebViewMessageEvent) => {
    let m: Msg;
    try {
      m = JSON.parse(e.nativeEvent.data) as Msg;
    } catch {
      return;
    }
    if (m.type === 'ready') {
      setReady(true);
      // Reprend l'avatar déjà créé, sur la couleur de profil.
      const bg = JSON.stringify(colorAt(color));
      const start = proposals[pick] ?? atelier;
      web.current?.injectJavaScript(`window.liberateBg=${bg};${start ? `window.liberateLoad(${JSON.stringify(start)});` : ''}true;`);
      return;
    }
    if (m.type === 'error') {
      setError(tr('Impossible d’enregistrer l’avatar. Réessaie.'));
      return;
    }
    if (m.type !== 'avatar' || saving) return;
    const base64 = m.jpeg.startsWith('data:image/jpeg;base64,') ? m.jpeg.slice('data:image/jpeg;base64,'.length) : null;
    if (!base64) return;
    setSaving(true);
    setError(null);
    try {
      const file = new File(Paths.document, `avatar-${Date.now()}.jpg`);
      file.write(base64, { encoding: 'base64' });
      const settings = m.settings.length <= ATELIER_MAX ? m.settings : null;
      const res = await uploadProfilePhoto(file.uri, userId, 'avatar');
      if (!res.ok) {
        deleteLocalPhoto(file.uri);
        warn();
        setError(photoErrorText(res.reason));
        return;
      }
      if (oldImage && oldImage !== file.uri) deleteLocalPhoto(oldImage);
      updateIdentity({ avatarImage: file.uri, avatarPath: res.path ?? null, atelier: settings, portrait: null, picMode: 'avatar' });
      track('avatar_saved', { atelier: true });
      success();
      router.back();
    } catch {
      setError(tr('Impossible d’enregistrer l’avatar. Réessaie.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={() => (tap(), router.back())} style={st.icon} hitSlop={8}>
          <Glyph name="close" size={22} color={colors.ink} />
        </Pressable>
        <Text style={st.title} accessibilityRole="header">
          {tr('Mon avatar')}
        </Text>
        <View style={st.icon} />
      </View>
      {error ? (
        <Txt v="small" style={st.error}>
          {error}
        </Txt>
      ) : null}
      {proposals.length ? (
        <View style={st.found}>
          <Txt v="small" style={{ textAlign: 'center' }}>
            {scarf ? tr('L’atelier n’a pas encore de voile : on a mis un bonnet en attendant.') : tr('Voilà ce qui te ressemble. Choisis, puis retouche ce que tu veux.')}
          </Txt>
          <View style={st.foundRow}>
            {proposals.length > 1
              ? proposals.map((p, i) => (
                  <Pressable
                    key={p}
                    accessibilityRole="button"
                    accessibilityLabel={tr('Proposition {0}', i + 1)}
                    accessibilityState={{ selected: i === pick }}
                    onPress={() => (tap(), setPick(i), load(p))}
                    style={[st.num, i === pick && st.numOn]}
                  >
                    <Text style={[st.numText, i === pick && { color: colors.onBrand }]}>{i + 1}</Text>
                  </Pressable>
                ))
              : null}
            <Pressable accessibilityRole="button" onPress={() => (tap(), setScanError(null), setIntro(true))} style={st.again}>
              <Text style={st.againText}>{tr('Refaire le selfie')}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => (tap(), setScanError(null), setIntro(true))} style={st.scan}>
          <Glyph name="scan" size={20} color={colors.accent} />
          <Text style={st.scanText}>{tr('Un avatar qui me ressemble')}</Text>
        </Pressable>
      )}
      <View style={{ flex: 1 }}>
        {page ? (
          <WebView
            ref={web}
            source={{ uri: page.uri }}
            originWhitelist={['*']}
            allowFileAccess
            allowFileAccessFromFileURLs
            allowingReadAccessToURL={Platform.OS === 'ios' ? page.dir : undefined}
            onMessage={onMessage}
            injectedJavaScript={ATELIER_SKIN}
            style={st.web}
            bounces={false}
            overScrollMode="never"
            setSupportMultipleWindows={false}
            onError={() => setError(tr('L’atelier n’a pas pu s’ouvrir. Réessaie.'))}
          />
        ) : null}
        {!ready || saving ? (
          <View style={st.cover} pointerEvents={saving ? 'auto' : 'none'}>
            <ActivityIndicator color={colors.accent} />
            <Txt v="small" style={{ color: colors.muted }}>
              {saving ? tr('Vérification de ton avatar…') : tr('Préparation de l’atelier…')}
            </Txt>
          </View>
        ) : null}
      </View>
      {intro ? (
        <SafeAreaView style={st.intro} edges={['top', 'bottom']}>
          <View style={st.head}>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} disabled={scanning} onPress={() => (tap(), setIntro(false))} style={st.icon} hitSlop={8}>
              <Glyph name="close" size={22} color={colors.ink} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={st.introBody}>
            <View style={st.halo}>
              {scanning ? <ActivityIndicator size="large" color={colors.accent} /> : <Glyph name="scan" size={64} color={colors.accent} strokeWidth={1.6} />}
            </View>
            <Txt v="title" style={{ textAlign: 'center' }} accessibilityRole="header">
              {scanning ? tr('On dessine ton avatar…') : tr('Un avatar qui te ressemble')}
            </Txt>
            <Txt v="body" style={{ textAlign: 'center', color: colors.muted }}>
              {scanning
                ? tr('Quelques secondes, le temps de choisir la coiffure, les yeux et le reste.')
                : tr('Prends un selfie de face, bien éclairé. On te propose jusqu’à 3 avatars, et tu peux tout retoucher.')}
            </Txt>
            {scanError ? (
              <View style={st.scanError} accessibilityLiveRegion="polite">
                <Txt v="small" style={{ color: colors.danger, textAlign: 'center' }}>{scanErrorText(scanError)}</Txt>
                {scanError === 'settings' ? (
                  <Pressable accessibilityRole="button" onPress={() => void openPhoneSettings()} style={st.again}>
                    <Text style={st.againText}>{tr('Ouvrir les réglages')}</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </ScrollView>
          {scanning ? null : (
            <View style={st.introFoot}>
              <Txt v="small" style={{ textAlign: 'center' }}>
                {account
                  ? tr('Ta photo est envoyée à Claude, l’IA d’Anthropic (États-Unis), seulement pour régler l’avatar. Liberate ne la garde pas et tes amis ne la voient pas.')
                  : scanErrorText('auth')}
              </Txt>
              {account ? (
                <>
                  <Pressable accessibilityRole="button" onPress={() => void scan('camera')} style={st.primary}>
                    <Glyph name="camera" size={20} color={colors.onBrand} />
                    <Text style={[st.scanText, { color: colors.onBrand }]}>{tr('D’accord, prendre un selfie')}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => void scan('library')} style={st.secondary}>
                    <Glyph name="image" size={20} color={colors.ink} />
                    <Text style={st.scanText}>{tr('Choisir dans la galerie')}</Text>
                  </Pressable>
                </>
              ) : null}
              <Pressable accessibilityRole="button" onPress={() => (tap(), setIntro(false))} style={st.again}>
                <Text style={st.againText}>{tr('Créer à la main')}</Text>
              </Pressable>
            </View>
          )}
        </SafeAreaView>
      ) : null}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  error: { color: colors.ink, textAlign: 'center', paddingHorizontal: space.lg, paddingBottom: space.sm },
  scan: { minHeight: 48, marginHorizontal: space.lg, marginBottom: space.sm, borderRadius: 999, backgroundColor: colors.brandSoft, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  scanText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  found: { paddingHorizontal: space.lg, paddingBottom: space.sm, gap: 6 },
  foundRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  num: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  numOn: { backgroundColor: colors.dark, borderColor: colors.accent },
  numText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  again: { minHeight: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  againText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, textDecorationLine: 'underline' },
  intro: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.bg },
  introBody: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: space.xl },
  halo: { width: 168, height: 168, borderRadius: 84, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  scanError: { backgroundColor: colors.surface, borderRadius: 16, padding: 12, gap: 4, alignSelf: 'stretch', alignItems: 'center' },
  introFoot: { paddingHorizontal: space.lg, paddingBottom: space.sm, gap: 10 },
  primary: { minHeight: 54, borderRadius: 999, backgroundColor: colors.dark, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  secondary: { minHeight: 54, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  web: { flex: 1, backgroundColor: colors.bg },
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.bg },
});
