import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { BackButton } from '../components/navigation/back-button';
import { ErrorState, FighterAvatar, LoadingState, SocialSearchField, SocialTabSet } from '../components/social/social-ui';
import { useTheme } from '../theme/theme-provider';
import { formatMessageTime } from '../utils/date';
import { useTranslation } from '../i18n/i18n';

function ClanIcon({ large = false }) {
  const { t } = useTranslation();
  const { clanStyles: clanStyle } = useTheme();
  return <View accessibilityLabel={t('clan.logoPlaceholder')} style={large ? clanStyle.clanIconLarge : clanStyle.clanIcon} />;
}

function MemberCard({ member, onPress, trailing }) {
  const { t } = useTranslation();
  const { clanStyles: clanStyle, socialStyles: social, styles } = useTheme();
  const content = <><FighterAvatar /><View style={clanStyle.memberInfo}><Text numberOfLines={1} style={social.friendName}>{member.name}</Text><Text style={social.friendClass}>{t(`class.${member.fighter_class}`)}</Text>{member.role ? <Text style={clanStyle.memberRole}>{t(`role.${member.role}`)}</Text> : null}</View>{trailing}</>;
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [clanStyle.memberCard, pressed && styles.buttonPressed]}>{content}</Pressable> : <View style={clanStyle.memberCard}>{content}</View>;
}

function localizeSystemMessage(body, t) {
  const patterns = [
    [/^(.+) joined the clan$/, 'clan.systemJoined'],
    [/^(.+) left the clan$/, 'clan.systemLeft'],
    [/^(.+) was removed from the clan$/, 'clan.systemRemoved'],
  ];
  for (const [pattern, key] of patterns) {
    const match = body?.match(pattern);
    if (match) return t(key, { name: match[1] });
  }
  return body;
}

function ClanMessage({ currentUserId, item }) {
  const { locale, t } = useTranslation();
  const { clanStyles: clanStyle, socialStyles: social } = useTheme();
  if (item.message_type === 'system') {
    return <View style={clanStyle.systemMessage}><Text style={clanStyle.systemMessageText}>{localizeSystemMessage(item.body, t)}</Text><Text style={clanStyle.systemMessageTime}>{formatMessageTime(item.created_at, locale)}</Text></View>;
  }
  const own = item.sender_user_id === currentUserId;
  return <View style={[social.messageRow, own && social.ownMessageRow]}><Text style={[clanStyle.senderName, own && clanStyle.ownSenderName]}>{own ? t('common.you') : item.sender_name}</Text><View style={[social.messageBubble, own && social.ownMessageBubble]}><Text style={[social.messageText, own && social.ownMessageText]}>{item.body}</Text><Text style={[social.messageTime, own && social.ownMessageTime]}>{formatMessageTime(item.created_at, locale)}</Text></View></View>;
}

function ClanChat({ clanId }) {
  const { t } = useTranslation();
  const { clanStyles: clanStyle, colors, socialStyles: social } = useTheme();
  const [conversation, setConversation] = useState(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const listRef = useRef(null);

  async function loadMessages({ quiet = false } = {}) {
    if (!quiet) setIsLoading(true);
    try {
      const data = await authApi.getClanMessages(clanId);
      setConversation(data);
      if (!quiet) setError('');
    } catch (loadError) {
      if (!quiet) setError(loadError.message || t('errors.loadClanChat'));
    } finally {
      if (!quiet) setIsLoading(false);
    }
  }

  useEffect(() => {
    loadMessages();
    const timer = setInterval(() => loadMessages({ quiet: true }), 4000);
    return () => clearInterval(timer);
  }, [clanId]);

  async function sendMessage() {
    const body = draft.trim();
    if (!body || isSending) return;
    setIsSending(true);
    setError('');
    try {
      const data = await authApi.sendClanMessage(clanId, body);
      setConversation((current) => current ? { ...current, messages: [...current.messages, data.message] } : current);
      setDraft('');
    } catch (sendError) {
      setError(sendError.message || t('errors.sendMessage'));
    } finally {
      setIsSending(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={social.chatPage}>
      {isLoading ? <LoadingState /> : error && !conversation ? <ErrorState message={error} onRetry={loadMessages} /> : <FlatList contentContainerStyle={clanStyle.clanMessagesContent} data={conversation?.messages || []} keyExtractor={(item) => item.id} onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })} ref={listRef} renderItem={({ item }) => <ClanMessage currentUserId={conversation.currentUserId} item={item} />} showsVerticalScrollIndicator={false} />}
      {error && conversation ? <Text style={social.inlineError}>{error}</Text> : null}
      <View style={social.composer}><TextInput maxLength={1000} multiline onChangeText={setDraft} placeholder={t('common.message')} placeholderTextColor={colors.muted} style={social.composerInput} value={draft} /><Pressable accessibilityRole="button" disabled={!draft.trim() || isSending} onPress={sendMessage} style={[social.sendButton, (!draft.trim() || isSending) && social.sendButtonDisabled]}>{isSending ? <ActivityIndicator color={colors.white} size="small" /> : <Text style={social.sendText}>{t('common.send')}</Text>}</Pressable></View>
    </KeyboardAvoidingView>
  );
}

function ClanMembers({ data, onOpenMember, onRefresh }) {
  const { t } = useTranslation();
  const { clanStyles: clanStyle, colors, socialStyles: social, styles } = useTheme();
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  async function respond(request, action) {
    setBusyId(request.id);
    setError('');
    try {
      await authApi.respondToClanRequest(data.clan.id, request.id, action);
      await onRefresh();
    } catch (responseError) {
      setError(responseError.message || t('errors.updateRequest'));
    } finally {
      setBusyId(null);
    }
  }

  const rows = [
    ...(data.joinRequests || []).map((request) => ({ ...request, rowType: 'request' })),
    ...data.members.map((member) => ({ ...member, rowType: 'member' })),
  ];
  return <View style={clanStyle.section}><View style={clanStyle.membersHeader}><Text style={clanStyle.sectionLabel}>{t('common.members')}</Text><Text style={clanStyle.memberCount}>{data.clan.member_count}/{data.clan.max_members}</Text></View>{error ? <Text style={styles.error}>{error}</Text> : null}<FlatList contentContainerStyle={clanStyle.memberList} data={rows} keyExtractor={(item) => `${item.rowType}-${item.id || item.user_id}`} renderItem={({ item, index }) => { if (item.rowType === 'request') { const trailing = busyId === item.id ? <ActivityIndicator color={colors.red} /> : <View style={social.responseActions}><Pressable accessibilityLabel={t('social.acceptNamed', { name: item.name })} accessibilityRole="button" onPress={() => respond(item, 'accept')} style={social.acceptButton}><Text style={social.acceptText}>✓</Text></Pressable><Pressable accessibilityLabel={t('social.rejectNamed', { name: item.name })} accessibilityRole="button" onPress={() => respond(item, 'reject')} style={social.rejectButton}><Text style={social.rejectText}>×</Text></Pressable></View>; return <View>{index === 0 ? <Text style={clanStyle.sectionLabel}>{t('clan.joinRequests')}</Text> : null}<View style={clanStyle.joinCard}><FighterAvatar /><View style={clanStyle.memberInfo}><Text numberOfLines={1} style={social.friendName}>{item.name}</Text><Text style={social.friendClass}>{t(`class.${item.fighter_class}`)}</Text></View>{trailing}</View></View>; } return <MemberCard member={item} onPress={() => onOpenMember(item, data.membership.role === 'leader' && item.user_id !== data.currentUserId)} />; }} showsVerticalScrollIndicator={false} /></View>;
}

export function ClanSection({ onCreateClan, onJoinClan, onOpenMember, onOpenSettings }) {
  const { t } = useTranslation();
  const { clanStyles: clanStyle, socialStyles: social } = useTheme();
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('chat');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  async function loadClan({ quiet = false } = {}) {
    if (!quiet) setIsLoading(true);
    try {
      setData(await authApi.getMyClan());
      if (!quiet) setError('');
    } catch (loadError) {
      if (!quiet) setError(loadError.message || t('errors.loadClan'));
    } finally {
      if (!quiet) setIsLoading(false);
    }
  }

  useEffect(() => {
    loadClan();
    const timer = setInterval(() => loadClan({ quiet: true }), 15000);
    return () => clearInterval(timer);
  }, []);

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={loadClan} />;
  if (!data?.clan) return <View style={clanStyle.section}><View style={social.state}><Text style={social.stateTitle}>{t('clan.notMemberTitle')}</Text><Text style={social.stateText}>{t('clan.notMemberText')}</Text></View><View style={clanStyle.emptyActions}><Pressable accessibilityRole="button" onPress={onJoinClan} style={clanStyle.secondaryButton}><Text style={clanStyle.secondaryButtonText}>{t('clan.join')}</Text></Pressable><Pressable accessibilityRole="button" onPress={onCreateClan} style={clanStyle.primaryButton}><Text style={clanStyle.primaryButtonText}>{t('clan.create')}</Text></Pressable></View></View>;

  return <View style={clanStyle.section}><View style={clanStyle.clanHeader}><ClanIcon /><View style={clanStyle.clanIdentity}><Text numberOfLines={1} style={clanStyle.clanName}>{data.clan.name}</Text><Text style={clanStyle.clanMeta}>{t('clan.summary', { visibility: t(`visibility.${data.clan.visibility}`), current: data.clan.member_count, maximum: data.clan.max_members })}</Text></View><Pressable accessibilityLabel={t('clan.settings')} accessibilityRole="button" onPress={() => onOpenSettings(data)} style={clanStyle.configButton}><Text style={clanStyle.configIcon}>•••</Text></Pressable></View><SocialTabSet badges={{ members: data.joinRequests?.length || 0 }} onSelect={setActiveTab} options={[{ id: 'chat', label: t('clan.chat') }, { id: 'members', label: t('common.members') }]} selected={activeTab} /><View style={social.content}>{activeTab === 'chat' ? <ClanChat clanId={data.clan.id} /> : <ClanMembers data={data} onOpenMember={(member, canRemove) => onOpenMember(member, data.clan.id, canRemove)} onRefresh={loadClan} />}</View></View>;
}

function ClanListCard({ clan, busy, onJoin }) {
  const { t } = useTranslation();
  const { clanStyles: clanStyle, colors } = useTheme();
  const full = clan.member_count >= clan.max_members;
  const pending = clan.join_status === 'pending';
  const disabled = busy || full || pending;
  const symbol = pending ? '→' : '+';
  const label = pending ? t('clan.joinRequestSent') : full ? t('clan.isFull', { name: clan.name }) : clan.visibility === 'public' ? t('clan.joinNamed', { name: clan.name }) : t('clan.requestJoinNamed', { name: clan.name });
  return <View style={clanStyle.memberCard}><ClanIcon /><View style={clanStyle.clanListInfo}><Text numberOfLines={1} style={clanStyle.clanListName}>{clan.name}</Text><Text style={clanStyle.clanMeta}>{t('clan.listSummary', { current: clan.member_count, maximum: clan.max_members, visibility: t(`visibility.${clan.visibility}`) })}</Text></View><Pressable accessibilityLabel={label} accessibilityRole="button" disabled={disabled} onPress={onJoin} style={[clanStyle.actionButton, disabled && clanStyle.actionButtonDisabled]}>{busy ? <ActivityIndicator color={colors.gray} size="small" /> : <Text style={[clanStyle.actionIcon, disabled && clanStyle.actionIconDisabled]}>{symbol}</Text>}</Pressable></View>;
}

export function ClanListScreen({ onBack, onJoined }) {
  const { t } = useTranslation();
  const { socialStyles: social, styles } = useTheme();
  const [query, setQuery] = useState('');
  const [clans, setClans] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setError('');
      try { const data = await authApi.searchClans(query.trim()); if (active) setClans(data.clans); }
      catch (loadError) { if (active) setError(loadError.message || t('errors.loadClans')); }
      finally { if (active) setIsLoading(false); }
    }, query ? 350 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);

  async function join(clan) {
    setBusyId(clan.id);
    setError('');
    try {
      const result = await authApi.joinClan(clan.id);
      if (result.joined) onJoined();
      else setClans((current) => current.map((item) => item.id === clan.id ? { ...item, join_status: 'pending' } : item));
    } catch (joinError) {
      setError(joinError.message || t('errors.joinClan'));
    } finally {
      setBusyId(null);
    }
  }

  return <SafeAreaView edges={['top', 'bottom']} style={social.detailSafeArea}><View style={social.detailPage}><View style={social.detailHeader}><BackButton onPress={onBack} style={social.backButton} /><Text style={social.detailTitle}>{t('clan.join')}</Text><View style={social.headerSpacer} /></View><SocialSearchField onChangeText={setQuery} placeholder={t('clan.search')} value={query} />{error ? <Text style={styles.error}>{error}</Text> : null}<View style={social.content}>{isLoading ? <LoadingState /> : !clans.length ? <View style={social.state}><Text style={social.stateText}>{t('clan.noneFound')}</Text></View> : <FlatList contentContainerStyle={social.searchResults} data={clans} keyExtractor={(item) => item.id} keyboardShouldPersistTaps="handled" renderItem={({ item }) => <ClanListCard busy={busyId === item.id} clan={item} onJoin={() => join(item)} />} showsVerticalScrollIndicator={false} />}</View></View></SafeAreaView>;
}

export function CreateClanScreen({ onBack, onCreated }) {
  const { t } = useTranslation();
  const { clanStyles: clanStyle, colors, socialStyles: social, styles } = useTheme();
  const [name, setName] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const valid = name.trim().length >= 3;

  async function create() {
    if (!valid || isCreating) return;
    setIsCreating(true);
    setError('');
    try { await authApi.createClan(name.trim(), visibility); onCreated(); }
    catch (createError) { setError(createError.message || t('errors.createClan')); setIsCreating(false); }
  }

  return <SafeAreaView edges={['top', 'bottom']} style={social.detailSafeArea}><View style={social.detailPage}><View style={social.detailHeader}><BackButton onPress={onBack} style={social.backButton} /><Text style={social.detailTitle}>{t('clan.create')}</Text><View style={social.headerSpacer} /></View><View style={clanStyle.creationContent}><Text style={clanStyle.fieldLabel}>{t('clan.name')}</Text><TextInput autoCapitalize="words" autoCorrect={false} maxLength={24} onChangeText={setName} placeholder={t('clan.namePlaceholder')} placeholderTextColor={colors.muted} style={clanStyle.nameInput} value={name} /><Text style={clanStyle.fieldLabel}>{t('clan.privacy')}</Text><View style={clanStyle.visibilityTabs}>{['public', 'private'].map((option) => <Pressable accessibilityRole="tab" accessibilityState={{ selected: visibility === option }} key={option} onPress={() => setVisibility(option)} style={[clanStyle.visibilityTab, visibility === option && clanStyle.visibilityTabActive]}><Text style={[clanStyle.visibilityText, visibility === option && clanStyle.visibilityTextActive]}>{t(`visibility.${option}`)}</Text></Pressable>)}</View>{error ? <Text style={styles.error}>{error}</Text> : null}<View style={social.content} /></View><Pressable accessibilityRole="button" disabled={!valid || isCreating} onPress={create} style={[clanStyle.fullWidthButton, (!valid || isCreating) && clanStyle.fullWidthButtonDisabled]}>{isCreating ? <ActivityIndicator color={colors.white} /> : <Text style={clanStyle.fullWidthButtonText}>{t('clan.createButton')}</Text>}</Pressable></View></SafeAreaView>;
}

export function ClanSettingsScreen({ data, onBack, onLeft }) {
  const { t } = useTranslation();
  const { clanStyles: clanStyle, colors, socialStyles: social, styles } = useTheme();
  const [isLeaving, setIsLeaving] = useState(false);
  const [error, setError] = useState('');
  async function leave() { setIsLeaving(true); setError(''); try { await authApi.leaveClan(data.clan.id); onLeft(); } catch (leaveError) { setError(leaveError.message || t('errors.leaveClan')); setIsLeaving(false); } }
  function confirm() { Alert.alert(t('clan.leaveTitle', { name: data.clan.name }), data.membership.role === 'leader' && data.clan.member_count > 1 ? t('clan.transferLeadership') : t('clan.leaveWarning'), [{ text: t('common.cancel'), style: 'cancel' }, { text: t('clan.leave'), style: 'destructive', onPress: leave }]); }
  return <SafeAreaView edges={['top', 'bottom']} style={social.detailSafeArea}><View style={social.friendSettingsPage}><View style={social.detailHeader}><BackButton onPress={onBack} style={social.backButton} /><Text style={social.detailTitle}>{t('social.clan')}</Text><View style={social.headerSpacer} /></View><View style={clanStyle.settingsProfile}><ClanIcon large /><Text style={clanStyle.settingsName}>{data.clan.name}</Text><Text style={clanStyle.settingsMeta}>{t('clan.listSummary', { current: data.clan.member_count, maximum: data.clan.max_members, visibility: t(`visibility.${data.clan.visibility}`) })}</Text></View><View style={social.friendSettingsFooter}>{error ? <Text style={styles.error}>{error}</Text> : null}<Pressable accessibilityRole="button" disabled={isLeaving} onPress={confirm} style={[social.removeFriendButton, isLeaving && social.removeFriendButtonDisabled]}>{isLeaving ? <ActivityIndicator color={colors.white} /> : <Text style={social.removeFriendText}>{t('clan.leave')}</Text>}</Pressable></View></View></SafeAreaView>;
}
