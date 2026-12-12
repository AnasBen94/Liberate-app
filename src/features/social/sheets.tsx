import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Modal, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glyph } from '@/components/brand';
import { success, tap, warn } from '@/lib/device';
import type { Friend, InviteError, ReportReason, SocialApi } from '@/lib/social';
import { colors, fonts } from '@/theme';

const INVITE_ERRORS: Record<InviteError, string> = {
  invalid: 'Ce code n’existe pas ou a expiré (un code dure 7 jours).',
  self: 'C’est ton propre code : envoie-le à un ami.',
  blocked: 'Impossible d’ajouter cette personne.',
  age_unknown: 'Il manque une date de naissance sur l’un des deux comptes.',
  age_mismatch: 'Pour la sécurité de chacun, un adulte et une personne de moins de 18 ans ne peuvent pas être amis sur Liberate.',
  network: 'Pas de connexion. Réessaie dans un instant.',
};

function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel="Fermer" />
      <View style={[st.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={st.handle} />
        <View style={st.sheetHead}>
          <Text accessibilityRole="header" style={st.sheetTitle}>{title}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={onClose} style={st.close} hitSlop={6}>
            <Glyph name="close" size={20} color={colors.ink} />
          </Pressable>
        </View>
        {children}
      </View>
    </Modal>
  );
}

/** Ajouter un ami : on partage son code, ou on entre celui d'un ami. Pas de recherche, pas d'annuaire. */
export function InviteSheet({ api, visible, onClose, onAdded }: { api: SocialApi; visible: boolean; onClose: () => void; onAdded: (f: Friend) => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Ajouter un ami">
      {visible ? <InviteBody api={api} onAdded={onAdded} /> : null}
    </Sheet>
  );
}

function InviteBody({ api, onAdded }: { api: SocialApi; onAdded: (f: Friend) => void }) {
  const [code, setCode] = useState<string | null>(null);
  const [entry, setEntry] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  useEffect(() => {
    let alive = true;
    api
      .createInvite()
      .then((c) => alive && setCode(c))
      .catch(() => alive && setCode(null));
    return () => {
      alive = false;
    };
  }, [api]);
  const add = async () => {
    setBusy(true);
    const r = await api.acceptInvite(entry).catch(() => ({ ok: false as const, error: 'network' as InviteError }));
    setBusy(false);
    if (!r.ok) {
      warn();
      setMsg({ text: INVITE_ERRORS[r.error], bad: true });
      return;
    }
    success();
    setEntry('');
    setMsg({ text: `${r.friend.prenom || 'Ton ami'} fait maintenant partie de tes amis.`, bad: false });
    onAdded(r.friend);
  };
  return (
    <>
      <Text style={st.text}>Les amis s’ajoutent seulement avec un code : pas de recherche, pas de profil public.</Text>
      <Text style={st.label}>Ton code (7 jours)</Text>
      <View style={st.codeRow}>
        <Text style={st.code} selectable accessibilityLabel={code ? `Ton code : ${code.split('').join(' ')}` : 'Code en cours de création'}>
          {code ?? '········'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Copier le code"
          disabled={!code}
          onPress={() => {
            if (!code) return;
            tap();
            void Clipboard.setStringAsync(code);
            setMsg({ text: 'Code copié.', bad: false });
          }}
          style={st.iconBtn}
        >
          <Glyph name="copy" size={20} color={colors.ink} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Partager le code"
          disabled={!code}
          onPress={() => code && void Share.share({ message: `Rejoins-moi sur Liberate : mon code ami est ${code}` }).catch(() => {})}
          style={st.iconBtn}
        >
          <Glyph name="share" size={20} color={colors.ink} />
        </Pressable>
      </View>
      <Text style={st.label}>Le code d’un ami</Text>
      <View style={st.codeRow}>
        <TextInput
          value={entry}
          onChangeText={(v) => (setEntry(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)), setMsg(null))}
          placeholder="ABCD2345"
          placeholderTextColor="#8E8C88"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={8}
          accessibilityLabel="Code d’un ami"
          style={st.input}
        />
        <Pressable accessibilityRole="button" onPress={add} disabled={entry.length !== 8 || busy} style={[st.addBtn, (entry.length !== 8 || busy) && { opacity: 0.4 }]}>
          <Text style={st.addText}>Ajouter</Text>
        </Pressable>
      </View>
      {msg ? (
        <Text style={[st.msg, { color: msg.bad ? colors.danger : colors.success }]} accessibilityLiveRegion="polite">
          {msg.text}
        </Text>
      ) : null}
      {api.mode === 'demo' ? <Text style={st.demo}>Aperçu : les amis sont fictifs et le code ne fonctionne qu’avec un compte.</Text> : null}
    </>
  );
}

const REASONS: { id: ReportReason; label: string }[] = [
  { id: 'harcelement', label: 'Harcèlement ou insultes' },
  { id: 'contenu_sexuel', label: 'Contenu sexuel' },
  { id: 'violence', label: 'Violence ou menace' },
  { id: 'spam', label: 'Spam ou arnaque' },
  { id: 'autre', label: 'Autre chose' },
];

/** Signaler un message, un moment ou une personne, et bloquer si besoin. */
export function ReportSheet({
  api,
  friend,
  target,
  visible,
  onClose,
  onBlocked,
}: {
  api: SocialApi;
  friend: Friend;
  target: { messageId?: string; momentId?: string } | null;
  visible: boolean;
  onClose: () => void;
  onBlocked: () => void;
}) {
  const name = friend.prenom || 'cette personne';
  return (
    <Sheet visible={visible} onClose={onClose} title={target?.messageId ? 'Signaler ce message' : target?.momentId ? 'Signaler ce moment' : `Signaler ou bloquer ${name}`}>
      {visible ? <ReportBody api={api} friend={friend} target={target} onBlocked={onBlocked} /> : null}
    </Sheet>
  );
}

function ReportBody({ api, friend, target, onBlocked }: { api: SocialApi; friend: Friend; target: { messageId?: string; momentId?: string } | null; onBlocked: () => void }) {
  const [done, setDone] = useState<string | null>(null);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const name = friend.prenom || 'cette personne';
  return (
    <>
      {done ? (
        <Text style={st.text} accessibilityLiveRegion="polite">{done}</Text>
      ) : (
        <>
          <Text style={st.text}>Le signalement est anonyme pour {name}. L’équipe le lit et peut supprimer le contenu ou le compte.</Text>
          {REASONS.map((r) => (
            <Pressable
              key={r.id}
              accessibilityRole="button"
              onPress={async () => {
                tap();
                await api.report({ targetId: friend.id, messageId: target?.messageId, momentId: target?.momentId, reason: r.id }).catch(() => {});
                setDone('Merci, c’est signalé. Tu peux aussi bloquer cette personne : elle ne pourra plus t’écrire.');
              }}
              style={st.reason}
            >
              <Text style={st.reasonText}>{r.label}</Text>
              <Glyph name="next" size={16} color={colors.muted} />
            </Pressable>
          ))}
        </>
      )}
      {confirmBlock ? (
        <View style={st.confirm}>
          <Text style={st.text}>Bloquer {name} ? Vous ne serez plus amis et {name} ne pourra plus t’écrire ni voir tes moments.</Text>
          <View style={st.codeRow}>
            <Pressable accessibilityRole="button" onPress={() => setConfirmBlock(false)} style={[st.addBtn, { backgroundColor: colors.field, flex: 1 }]}>
              <Text style={[st.addText, { color: colors.ink }]}>Annuler</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={async () => {
                await api.block(friend.id).catch(() => {});
                success();
                onBlocked();
              }}
              style={[st.addBtn, { backgroundColor: colors.danger, flex: 1 }]}
            >
              <Text style={st.addText}>Bloquer</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setConfirmBlock(true)} style={st.blockRow}>
          <Glyph name="ban" size={18} color={colors.danger} />
          <Text style={[st.reasonText, { color: colors.danger }]}>Bloquer {name}</Text>
        </Pressable>
      )}
    </>
  );
}

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 8, gap: 10 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.line, marginBottom: 6 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontFamily: fonts.semibold, fontSize: 20, color: colors.ink, flex: 1 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.ink },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted, marginTop: 6 },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  code: { flex: 1, fontFamily: fonts.bold, fontSize: 28, letterSpacing: 4, color: colors.ink, backgroundColor: colors.white, borderRadius: 18, paddingVertical: 12, textAlign: 'center' },
  iconBtn: { width: 52, height: 52, borderRadius: 18, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 52, borderRadius: 18, backgroundColor: colors.white, paddingHorizontal: 16, fontFamily: fonts.semibold, fontSize: 20, letterSpacing: 3, color: colors.ink },
  addBtn: { minHeight: 52, paddingHorizontal: 18, borderRadius: 18, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  addText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  msg: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  demo: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  reason: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.white },
  reasonText: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
  blockRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 },
  confirm: { gap: 10, marginTop: 4 },
});
