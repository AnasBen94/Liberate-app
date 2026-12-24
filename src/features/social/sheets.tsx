import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfilePic } from '@/components/profilePic';
import { Glyph } from '@/components/brand';
import { Switch } from '@/components/settings';
import { track } from '@/lib/analytics';
import { success, tap, warn } from '@/lib/device';
import type {
  Friend,
  FriendState,
  InviteError,
  PseudoError,
  ReportReason,
  RequestError,
  SocialApi,
  SocialProfile,
  UserResult,
} from '@/lib/social';
import { shareOnWhatsApp } from '@/lib/whatsapp';
import { colors, fonts } from '@/theme';
import { tr } from '@/i18n/tr';

const INVITE_ERRORS: Record<InviteError, string> = {
  invalid: tr('Ce code n’existe pas ou a expiré (un code dure 7 jours).'),
  self: tr('C’est ton propre code : envoie-le à un ami.'),
  blocked: tr('Impossible d’ajouter cette personne.'),
  age_unknown: tr('Il manque une date de naissance sur l’un des deux comptes.'),
  age_mismatch: tr('Pour la sécurité de chacun, un adulte et une personne de moins de 18 ans ne peuvent pas être amis sur Liberate.'),
  network: tr('Pas de connexion. Réessaie dans un instant.'),
};

function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={st.backdrop} onPress={onClose} accessibilityLabel={tr('Fermer')} />
        <View style={[st.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          <View style={st.handle} />
          <View style={st.sheetHead}>
            <Text accessibilityRole="header" style={st.sheetTitle}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('Fermer')} onPress={onClose} style={st.close} hitSlop={6}>
              <Glyph name="close" size={20} color={colors.ink} />
            </Pressable>
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Ajouter un ami : par pseudo (demande à accepter) ou par code (amis tout de suite). */
export function InviteSheet({ api, visible, onClose, onAdded }: { api: SocialApi; visible: boolean; onClose: () => void; onAdded: (f: Friend) => void }) {
  const [tab, setTab] = useState<'search' | 'code'>('search');
  return (
    <Sheet visible={visible} onClose={onClose} title={tr('Ajouter un ami')}>
      <View style={st.tabs} accessibilityRole="tablist">
        {(
          [
            ['search', 'Rechercher'],
            ['code', 'Code'],
          ] as const
        ).map(([id, label]) => (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === id }}
            onPress={() => (tap(), setTab(id))}
            style={[st.tab, tab === id && st.tabOn]}
          >
            <Text style={[st.tabText, tab === id && { color: colors.onBrand }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {visible ? tab === 'search' ? <SearchBody api={api} onAdded={onAdded} /> : <CodeBody api={api} onAdded={onAdded} /> : null}
    </Sheet>
  );
}

const PSEUDO_ERRORS: Record<PseudoError, string> = {
  invalid: tr('3 à 20 caractères : lettres sans accent, chiffres, point ou tiret bas (pas au début ni à la fin).'),
  taken: tr('Ce pseudo est déjà pris.'),
  network: tr('Pas de connexion. Réessaie dans un instant.'),
};

const REQUEST_ERRORS: Record<RequestError, string> = {
  self: tr('C’est toi !'),
  not_found: tr('Cette personne n’est plus disponible.'),
  age_unknown: tr('Ajoute ta date de naissance dans ton profil pour envoyer des demandes.'),
  pseudo_required: tr('Choisis d’abord ton pseudo.'),
  limit: tr('Tu as déjà 20 demandes en attente. Attends les réponses ou annules-en quelques-unes.'),
  network: tr('Pas de connexion. Réessaie dans un instant.'),
};

const clean = (v: string) => v.trim().replace(/^@/, '').toLowerCase();

/** Recherche par pseudo. On n'envoie qu'une demande : l'autre accepte ou non. */
function Field({ icon, children }: { icon: React.ReactNode; children: (focus: { onFocus: () => void; onBlur: () => void }) => React.ReactNode }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[st.inputWrap, focused && st.inputFocus]}>
      {icon}
      {children({ onFocus: () => setFocused(true), onBlur: () => setFocused(false) })}
    </View>
  );
}

function SearchBody({ api, onAdded }: { api: SocialApi; onAdded: (f: Friend) => void }) {
  const [profile, setProfile] = useState<SocialProfile | null>(null);
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{ q: string; items: UserResult[] } | null>(null);
  const [states, setStates] = useState<Record<string, FriendState>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .profile()
      .then((p) => alive && setProfile(p))
      .catch(() => alive && setMsg({ text: REQUEST_ERRORS.network, bad: true }));
    return () => {
      alive = false;
    };
  }, [api]);

  const q = clean(query);
  // Recherche après une courte pause dans la frappe.
  useEffect(() => {
    if (q.length < 3 || !profile?.pseudo) return;
    let alive = true;
    const t = setTimeout(() => {
      api
        .search(q)
        .then((items) => alive && setFound({ q, items }))
        .catch(() => alive && setMsg({ text: REQUEST_ERRORS.network, bad: true }));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [api, q, profile?.pseudo]);

  const minor = profile?.minor === true;
  const visible = profile?.discoverable ?? !minor;

  const savePseudo = async () => {
    setBusy(true);
    const r = await api.setPseudo(draft).catch(() => ({ ok: false as const, error: 'network' as PseudoError }));
    setBusy(false);
    if (!r.ok) {
      warn();
      setMsg({ text: PSEUDO_ERRORS[r.error], bad: true });
      return;
    }
    success();
    setMsg(null);
    setProfile((p) => (p ? { ...p, pseudo: r.pseudo } : p));
  };

  const act = async (u: UserResult, state: FriendState) => {
    tap();
    setMsg(null);
    if (state === 'sent') {
      await api.cancelRequest(u.id).catch(() => {});
      setStates((m) => ({ ...m, [u.id]: 'none' }));
      return;
    }
    const r = await api.request(u.id).catch(() => ({ ok: false as const, error: 'network' as RequestError }));
    if (!r.ok) {
      warn();
      setMsg({ text: REQUEST_ERRORS[r.error], bad: true });
      return;
    }
    success();
    setStates((m) => ({ ...m, [u.id]: r.state }));
    if (r.state === 'friend') {
      setMsg({ text: tr('@{0} fait maintenant partie de tes amis.', u.pseudo), bad: false });
      onAdded({ id: u.id, prenom: u.pseudo, pseudo: u.pseudo });
    }
  };

  if (!profile) return <Text style={st.text}>{tr('Chargement…')}</Text>;

  if (!profile.pseudo) {
    return (
      <>
        <Text style={st.text}>{tr('Choisis ton pseudo : c’est lui que tes amis cherchent, et lui qu’ils voient avec tes demandes.')}</Text>
        <View style={st.codeRow}>
          <View style={{ flex: 1 }}>
          <Field icon={<Text style={st.at}>@</Text>}>
            {(focus) => (
            <TextInput
              {...focus}
              value={draft}
              onChangeText={(v) => (setDraft(v.toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 20)), setMsg(null))}
              placeholder="ton.pseudo"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={20}
              accessibilityLabel={tr('Ton pseudo')}
              style={st.pseudoInput}
            />
            )}
          </Field>
          </View>
          <Pressable accessibilityRole="button" onPress={savePseudo} disabled={draft.length < 3 || busy} style={[st.addBtn, (draft.length < 3 || busy) && { opacity: 0.4 }]}>
            <Text style={st.addText}>{tr('Valider')}</Text>
          </Pressable>
        </View>
        <Text style={st.demo}>{tr('3 à 20 caractères : lettres sans accent, chiffres, point, tiret bas. Évite ton nom de famille.')}</Text>
        {msg ? <Text style={[st.msg, { color: msg.bad ? colors.danger : colors.success }]} accessibilityLiveRegion="polite">{msg.text}</Text> : null}
      </>
    );
  }

  const items = found && found.q === q ? found.items : null;
  return (
    <>
      <View style={st.visRow}>
        <View style={{ flex: 1 }}>
          <Text style={st.reasonText}>{tr('Me trouver par @{0}', profile.pseudo)}</Text>
          <Text style={st.demo}>
            {minor
              ? tr('Seuls les 15-17 ans qui connaissent ton pseudo exact te trouvent. Les adultes, jamais.')
              : tr('Les adultes qui cherchent ton pseudo peuvent t’envoyer une demande.')}
          </Text>
        </View>
        <Switch
          on={visible}
          label={tr('Me trouver par @{0}', profile.pseudo)}
          onPress={() => {
            const v = !visible;
            setProfile({ ...profile, discoverable: v });
            void api.setDiscoverable(v).catch(() => {});
          }}
        />
      </View>
      <Field icon={<Glyph name="search" size={18} color={colors.muted} />}>
        {(focus) => (
        <TextInput
          {...focus}
          value={query}
          onChangeText={(v) => (setQuery(v.slice(0, 21)), setMsg(null))}
          placeholder={minor ? tr('Pseudo exact de ton ami') : tr('Rechercher un pseudo')}
          placeholderTextColor={colors.placeholder}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={tr('Rechercher un pseudo')}
          style={st.pseudoInput}
        />
        )}
      </Field>
      {msg ? <Text style={[st.msg, { color: msg.bad ? colors.danger : colors.success }]} accessibilityLiveRegion="polite">{msg.text}</Text> : null}
      <ScrollView style={{ maxHeight: 300 }} keyboardShouldPersistTaps="handled">
        {q.length < 3 ? (
          <Text style={st.demo}>{tr('Au moins 3 caractères. Tu ne trouveras que les personnes qui ont choisi d’être visibles.')}</Text>
        ) : items == null ? (
          <Text style={st.demo}>{tr('Recherche…')}</Text>
        ) : items.length === 0 ? (
          <Text style={st.text}>{tr('Personne avec ce pseudo. Vérifie l’orthographe, ou passe par un code.')}</Text>
        ) : (
          items.map((u) => {
            const state = states[u.id] ?? u.state;
            const label = state === 'none' ? tr('Ajouter') : state === 'sent' ? tr('Envoyée') : state === 'received' ? tr('Accepter') : tr('Ami');
            return (
              <View key={u.id} style={st.resultRow}>
                <ProfilePic name={u.pseudo} size={40} />
                <Text style={[st.reasonText, { flex: 1 }]} numberOfLines={1}>@{u.pseudo}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={state === 'sent' ? tr('Annuler la demande à @{0}', u.pseudo) : `${label} @${u.pseudo}`}
                  disabled={state === 'friend'}
                  onPress={() => void act(u, state)}
                  style={[st.smallAction, state === 'sent' || state === 'friend' ? { backgroundColor: colors.field } : null]}
                >
                  <Text style={[st.smallActionText, (state === 'sent' || state === 'friend') && { color: colors.ink }]}>{label}</Text>
                </Pressable>
              </View>
            );
          })
        )}
      </ScrollView>
      {api.mode === 'demo' && !minor ? <Text style={st.demo}>{tr('Aperçu : essaie « sam » ou « sara ». Ces comptes sont fictifs.')}</Text> : null}
    </>
  );
}

/** Par code : on partage le sien ou on entre celui d'un ami, et on est amis tout de suite. */
function CodeBody({ api, onAdded }: { api: SocialApi; onAdded: (f: Friend) => void }) {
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
    setMsg({ text: tr('{0} fait maintenant partie de tes amis.', r.friend.prenom || tr('Ton ami')), bad: false });
    onAdded(r.friend);
  };
  return (
    <>
      <Text style={st.text}>{tr('Envoie ton code à quelqu’un que tu connais, ou entre le sien : vous êtes amis tout de suite.')}</Text>
      <Text style={st.label}>{tr('Ton code (7 jours)')}</Text>
      <View style={st.codeRow}>
        <Text style={st.code} selectable accessibilityLabel={code ? tr('Ton code : {0}', code.split('').join(' ')) : tr('Code en cours de création')}>
          {code ?? '········'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('Copier le code')}
          disabled={!code}
          onPress={() => {
            if (!code) return;
            tap();
            void Clipboard.setStringAsync(code);
            setMsg({ text: tr('Code copié.'), bad: false });
          }}
          style={st.iconBtn}
        >
          <Glyph name="copy" size={20} color={colors.ink} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('Partager le code')}
          disabled={!code}
          onPress={() => code && void Share.share({ message: tr('Rejoins-moi sur Liberate : mon code ami est {0}. Une petite quête par jour, à deux.', code) }).catch(() => {})}
          style={st.iconBtn}
        >
          <Glyph name="share" size={20} color={colors.ink} />
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={!code}
        onPress={() => {
          if (!code) return;
          tap();
          track('invite_shared', { by: 'whatsapp' });
          void shareOnWhatsApp(tr('Rejoins-moi sur Liberate : mon code ami est {0}. Une petite quête par jour, à deux.', code));
        }}
        style={[st.whatsapp, !code && { opacity: 0.4 }]}
      >
        <Glyph name="chat" size={20} color={colors.onBrand} />
        <Text style={st.addText}>{tr('Envoyer par WhatsApp')}</Text>
      </Pressable>
      <Text style={st.label}>{tr('Le code d’un ami')}</Text>
      <View style={st.codeRow}>
        <TextInput
          value={entry}
          onChangeText={(v) => (setEntry(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)), setMsg(null))}
          placeholder="ABCD2345"
          placeholderTextColor={colors.placeholder}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={8}
          accessibilityLabel={tr('Code d’un ami')}
          style={st.input}
        />
        <Pressable accessibilityRole="button" onPress={add} disabled={entry.length !== 8 || busy} style={[st.addBtn, (entry.length !== 8 || busy) && { opacity: 0.4 }]}>
          <Text style={st.addText}>{tr('Ajouter')}</Text>
        </Pressable>
      </View>
      {msg ? (
        <Text style={[st.msg, { color: msg.bad ? colors.danger : colors.success }]} accessibilityLiveRegion="polite">
          {msg.text}
        </Text>
      ) : null}
      {api.mode === 'demo' ? <Text style={st.demo}>{tr('Aperçu : les amis sont fictifs et le code ne fonctionne qu’avec un compte.')}</Text> : null}
    </>
  );
}

const REASONS: { id: ReportReason; label: string }[] = [
  { id: 'harcelement', label: tr('Harcèlement ou insultes') },
  { id: 'contenu_sexuel', label: tr('Contenu sexuel') },
  { id: 'violence', label: tr('Violence ou menace') },
  { id: 'spam', label: tr('Spam ou arnaque') },
  { id: 'autre', label: tr('Autre chose') },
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
  target: { messageId?: string; momentId?: string; storyId?: string } | null;
  visible: boolean;
  onClose: () => void;
  onBlocked: () => void;
}) {
  const name = friend.prenom || tr('cette personne');
  return (
    <Sheet visible={visible} onClose={onClose} title={target?.messageId ? tr('Signaler ce message') : target?.momentId ? tr('Signaler ce moment') : target?.storyId ? tr('Signaler cette story') : tr('Signaler ou bloquer {0}', name)}>
      {visible ? <ReportBody api={api} friend={friend} target={target} onBlocked={onBlocked} /> : null}
    </Sheet>
  );
}

function ReportBody({ api, friend, target, onBlocked }: { api: SocialApi; friend: Friend; target: { messageId?: string; momentId?: string; storyId?: string } | null; onBlocked: () => void }) {
  const [done, setDone] = useState<string | null>(null);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const name = friend.prenom || tr('cette personne');
  return (
    <>
      {done ? (
        <Text style={st.text} accessibilityLiveRegion="polite">{done}</Text>
      ) : (
        <>
          <Text style={st.text}>{tr('Le signalement est anonyme pour {0}. L’équipe le lit et peut supprimer le contenu ou le compte.', name)}</Text>
          {REASONS.map((r) => (
            <Pressable
              key={r.id}
              accessibilityRole="button"
              onPress={async () => {
                tap();
                await api.report({ targetId: friend.id, messageId: target?.messageId, momentId: target?.momentId, storyId: target?.storyId, reason: r.id }).catch(() => {});
                setDone(tr('Merci, c’est signalé. Tu peux aussi bloquer cette personne : elle ne pourra plus t’écrire.'));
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
          <Text style={st.text}>{tr('Bloquer {0} ? Vous ne serez plus amis et {1} ne pourra plus t’écrire ni voir tes moments.', name, name)}</Text>
          <View style={st.codeRow}>
            <Pressable accessibilityRole="button" onPress={() => setConfirmBlock(false)} style={[st.addBtn, { backgroundColor: colors.field, flex: 1 }]}>
              <Text style={[st.addText, { color: colors.ink }]}>{tr('Annuler')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={async () => {
                await api.block(friend.id).catch(() => {});
                success();
                onBlocked();
              }}
              style={[st.addBtn, { backgroundColor: colors.dangerFill, flex: 1 }]}
            >
              <Text style={st.addText}>{tr('Bloquer')}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setConfirmBlock(true)} style={st.blockRow}>
          <Glyph name="ban" size={18} color={colors.danger} />
          <Text style={[st.reasonText, { color: colors.danger }]}>{tr('Bloquer {0}', name)}</Text>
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
  code: { flex: 1, fontFamily: fonts.bold, fontSize: 28, letterSpacing: 4, color: colors.ink, backgroundColor: colors.surface, borderRadius: 18, paddingVertical: 12, textAlign: 'center' },
  iconBtn: { width: 52, height: 52, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 52, borderRadius: 18, backgroundColor: colors.surface, paddingHorizontal: 16, fontFamily: fonts.semibold, fontSize: 20, letterSpacing: 3, color: colors.ink },
  whatsapp: { flexDirection: 'row', gap: 10, minHeight: 52, borderRadius: 999, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  addBtn: { minHeight: 52, paddingHorizontal: 18, borderRadius: 18, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  addText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.onBrand },
  msg: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  demo: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  reason: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.surface },
  reasonText: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
  blockRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 },
  confirm: { gap: 10, marginTop: 4 },
  tabs: { flexDirection: 'row', backgroundColor: colors.field, borderRadius: 999, padding: 4, gap: 4 },
  tab: { flex: 1, minHeight: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.dark },
  tabText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  inputWrap: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 18, backgroundColor: colors.surface, paddingHorizontal: 14, borderWidth: 2, borderColor: 'transparent' },
  inputFocus: { borderColor: colors.accent },
  at: { fontFamily: fonts.semibold, fontSize: 18, color: colors.muted },
  // Sur le web, le contour de focus est porté par le cadre autour du champ.
  pseudoInput: { flex: 1, minWidth: 0, minHeight: 48, fontFamily: fonts.medium, fontSize: 17, color: colors.ink, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null) },
  visRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 18, padding: 14 },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 6 },
  smallAction: { minHeight: 40, minWidth: 92, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  smallActionText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.onBrand },
});
