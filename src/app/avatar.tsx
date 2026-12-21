import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import atelierPage from '@/assets/avatar/atelier.html';
import { Glyph } from '@/components/brand';
import { Txt } from '@/components/ui';
import { deleteLocalPhoto, uploadProfilePhoto } from '@/features/profile/photo';
import { tr } from '@/i18n/tr';
import { track } from '@/lib/analytics';
import { success, tap, warn } from '@/lib/device';
import { colorAt, photoErrorText } from '@/lib/identity';
import { ATELIER_MAX } from '@/lib/memoji';
import { useApp } from '@/store/app';
import { colors, fonts, space } from '@/theme';

type Msg = { type: 'ready' } | { type: 'avatar'; jpeg: string; settings: string } | { type: 'error'; message: string };

/**
 * Mon avatar : l'Atelier d'Anas (visage, regard, nez, bouche, cheveux, pilosité, expressions, accessoires, tenues),
 * embarqué dans l'appli et utilisable hors ligne. « Utiliser cet avatar » renvoie une image de 512 px sur la
 * couleur de profil et les réglages (pour retoucher plus tard). L'image est vérifiée par le serveur comme une
 * photo avant d'être montrée aux amis ; elle a son propre emplacement, la photo n'est pas effacée.
 */
export default function AvatarAtelier() {
  const atelier = useApp((s) => s.profile.atelier);
  const oldImage = useApp((s) => s.profile.avatarImage);
  const color = useApp((s) => s.profile.color);
  const userId = useApp((s) => s.userId);
  const updateIdentity = useApp((s) => s.updateIdentity);
  const web = useRef<InstanceType<typeof WebView>>(null);
  const [page, setPage] = useState<{ uri: string; dir: string } | null>(null);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      const load = atelier ? `window.liberateLoad(${JSON.stringify(atelier)});` : '';
      web.current?.injectJavaScript(`window.liberateBg=${bg};${load}true;`);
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
      updateIdentity({ avatarImage: file.uri, avatarPath: res.path ?? null, atelier: settings, picMode: 'avatar' });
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
            style={st.web}
            bounces={false}
            overScrollMode="never"
            setSupportMultipleWindows={false}
            onError={() => setError(tr('L’atelier n’a pas pu s’ouvrir. Réessaie.'))}
          />
        ) : null}
        {!ready || saving ? (
          <View style={st.cover} pointerEvents={saving ? 'auto' : 'none'}>
            <ActivityIndicator color={colors.brand} />
            <Txt v="small" style={{ color: colors.muted }}>
              {saving ? tr('Vérification de ton avatar…') : tr('Préparation de l’atelier…')}
            </Txt>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  error: { color: colors.ink, textAlign: 'center', paddingHorizontal: space.lg, paddingBottom: space.sm },
  web: { flex: 1, backgroundColor: colors.bg },
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: 'rgba(244,243,240,0.85)' },
});
