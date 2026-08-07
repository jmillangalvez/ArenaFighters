import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { BackButton } from '../components/navigation/back-button';
import { ErrorState, FighterAvatar, LoadingState, SocialSearchField, SocialTabSet as TabSet } from '../components/social/social-ui';
import { useTheme } from '../theme/theme-provider';
import { formatMessageTime } from '../utils/date';
import { useTranslation } from '../i18n/i18n';

function FriendRow({ friend, currentUserId, onPress }) {
  const { t } = useTranslation();
  const { socialStyles: social, styles } = useTheme();
  const prefix = friend.last_message_sender_id === currentUserId ? t('social.youPrefix') : '';
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [social.friendCard, pressed && styles.buttonPressed]}>
      <FighterAvatar />
      <View style={social.friendInfo}>
        <Text numberOfLines={1} style={social.friendName}>{friend.name}</Text>
        <Text style={social.friendClass}>{t(`class.${friend.fighter_class}`)}</Text>
        {friend.last_message ? <Text numberOfLines={1} style={social.lastMessage}>{prefix}{friend.last_message}</Text> : null}
      </View>
      {friend.unread_count > 0 ? <View style={social.unreadBubble}><Text style={social.unreadText}>{friend.unread_count > 99 ? '99+' : friend.unread_count}</Text></View> : null}
    </Pressable>
  );
}

function LeaderboardRow({ entry, isCurrentUser, onPress }) {
  const { t } = useTranslation();
  const { socialStyles: social, styles } = useTheme();
  return (
    <Pressable
      accessibilityLabel={t('social.viewFighter', { name: entry.name })}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [social.leaderboardRow, isCurrentUser && social.leaderboardRowCurrent, pressed && styles.buttonPressed]}
    >
      <Text selectable style={[social.leaderboardRank, entry.rank <= 3 && social.leaderboardRankTop]}>#{entry.rank}</Text>
      <FighterAvatar />
      <View style={social.leaderboardIdentity}>
        <View style={social.leaderboardNameRow}>
          <Text selectable numberOfLines={1} style={social.friendName}>{entry.name}</Text>
          {isCurrentUser ? <Text style={social.leaderboardYou}>{t('common.youUpper')}</Text> : null}
        </View>
        <Text selectable style={social.friendClass}>{t(`class.${entry.fighter_class}`)}</Text>
      </View>
      <View style={social.leaderboardLevel}>
        <Text style={social.leaderboardLevelLabel}>{t('common.level').toLocaleUpperCase()}</Text>
        <Text selectable style={social.leaderboardLevelValue}>{entry.level}</Text>
      </View>
    </Pressable>
  );
}

function Leaderboard({ onOpenUser }) {
  const { t } = useTranslation();
  const { socialStyles: social } = useTheme();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  async function loadLeaderboard({ refresh = false } = {}) {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError('');
    try {
      setData(await authApi.getLeaderboard());
    } catch (loadError) {
      setError(loadError.message || t('errors.loadLeaderboard'));
    } finally {
      if (refresh) setIsRefreshing(false);
      else setIsLoading(false);
    }
  }

  useEffect(() => { loadLeaderboard(); }, []);

  if (isLoading) return <LoadingState />;
  if (error && !data) return <ErrorState message={error} onRetry={loadLeaderboard} />;
  if (!data?.entries.length) return <View style={social.state}><Text style={social.stateTitle}>{t('social.noRankedTitle')}</Text><Text style={social.stateText}>{t('social.noRankedText')}</Text></View>;

  return (
    <FlatList
      contentContainerStyle={social.leaderboardList}
      contentInsetAdjustmentBehavior="automatic"
      data={data.entries}
      keyExtractor={(item) => item.character_id}
      ListHeaderComponent={error ? <Text style={social.leaderboardError}>{error}</Text> : null}
      onRefresh={() => loadLeaderboard({ refresh: true })}
      refreshing={isRefreshing}
      renderItem={({ item }) => <LeaderboardRow entry={item} isCurrentUser={item.user_id === data.currentUserId} onPress={() => onOpenUser(item)} />}
      showsVerticalScrollIndicator={false}
    />
  );
}

export function SocialScreen({ clanContent, onAddFriend, onOpenChat, onOpenUser, onSelectTab, selectedTab }) {
  const { t } = useTranslation();
  const { socialStyles: social, styles } = useTheme();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  async function loadSummary({ quiet = false } = {}) {
    if (!quiet) setIsLoading(true);
    setError('');
    try {
      setSummary(await authApi.getSocialSummary());
    } catch (loadError) {
      if (!quiet) setError(loadError.message || t('errors.loadFriends'));
    } finally {
      if (!quiet) setIsLoading(false);
    }
  }

  useEffect(() => {
    loadSummary();
    const timer = setInterval(() => loadSummary({ quiet: true }), 15000);
    return () => clearInterval(timer);
  }, []);

  const renderChat = () => {
    if (isLoading) return <LoadingState />;
    if (error) return <ErrorState message={error} onRetry={loadSummary} />;
    if (!summary?.friends.length) return <View style={social.state}><Text style={social.stateTitle}>{t('social.noFriendsTitle')}</Text><Text style={social.stateText}>{t('social.noFriendsText')}</Text></View>;
    return <FlatList contentContainerStyle={social.listContent} data={summary.friends} keyExtractor={(item) => item.user_id} renderItem={({ item }) => <FriendRow currentUserId={summary.currentUserId} friend={item} onPress={() => onOpenChat(item)} />} showsVerticalScrollIndicator={false} />;
  };

  return (
    <SafeAreaView edges={['top']} style={social.safeArea}>
      <View style={social.page}>
        <Text style={social.title}>{t('social.title')}</Text>
        <TabSet onSelect={onSelectTab} options={[{ id: 'friends', label: t('social.friends') }, { id: 'clan', label: t('social.clan') }, { id: 'leaderboard', label: t('social.leaderboard') }]} selected={selectedTab} />
        <View style={social.content}>
          {selectedTab === 'friends' ? renderChat() : selectedTab === 'clan' ? clanContent : <Leaderboard onOpenUser={onOpenUser} />}
        </View>
        {selectedTab === 'friends' ? <View style={social.addFriendArea}><Pressable accessibilityRole="button" onPress={onAddFriend} style={({ pressed }) => [social.addFriendButton, pressed && styles.buttonPressed]}><Text style={social.addFriendText}>{t('social.addFriend')}</Text>{summary?.incomingRequestCount > 0 ? <View style={social.requestBubble}><Text style={social.requestBubbleText}>{summary.incomingRequestCount > 99 ? '99+' : summary.incomingRequestCount}</Text></View> : null}</Pressable></View> : null}
      </View>
    </SafeAreaView>
  );
}

function FighterActionCard({ fighter, onAdd, isSending }) {
  const { t } = useTranslation();
  const { colors, socialStyles: social } = useTheme();
  const disabled = fighter.relationship !== 'none' || isSending;
  const labels = { outgoing: t('social.requestSent'), incoming: t('social.requestReceived'), friends: t('social.alreadyFriends') };
  const symbols = { outgoing: '→', incoming: '…', friends: '✓' };
  return (
    <View style={social.actionCard}>
      <FighterAvatar />
      <View style={social.cardInfo}><Text numberOfLines={1} style={social.friendName}>{fighter.name}</Text><Text style={social.friendClass}>{t(`class.${fighter.fighter_class}`)}</Text></View>
      <Pressable accessibilityLabel={disabled ? labels[fighter.relationship] || t('social.sending') : t('social.addNamed', { name: fighter.name })} accessibilityRole="button" disabled={disabled} onPress={onAdd} style={[social.iconButton, disabled && social.iconButtonDisabled]}>
        {isSending ? <ActivityIndicator color={colors.gray} size="small" /> : <Text style={disabled ? social.iconTextDisabled : social.iconText}>{disabled ? symbols[fighter.relationship] : '+'}</Text>}
      </Pressable>
    </View>
  );
}

function RequestCard({ request, isResponding, onRespond }) {
  const { t } = useTranslation();
  const { colors, socialStyles: social } = useTheme();
  return (
    <View style={social.actionCard}>
      <FighterAvatar />
      <View style={social.cardInfo}><Text numberOfLines={1} style={social.friendName}>{request.name}</Text><Text style={social.friendClass}>{t(`class.${request.fighter_class}`)}</Text></View>
      {isResponding ? <ActivityIndicator color={colors.red} /> : <View style={social.responseActions}><Pressable accessibilityLabel={t('social.acceptNamed', { name: request.name })} accessibilityRole="button" onPress={() => onRespond('accept')} style={social.acceptButton}><Text style={social.acceptText}>✓</Text></Pressable><Pressable accessibilityLabel={t('social.rejectNamed', { name: request.name })} accessibilityRole="button" onPress={() => onRespond('reject')} style={social.rejectButton}><Text style={social.rejectText}>×</Text></Pressable></View>}
    </View>
  );
}

export function FriendManagementScreen({ onBack }) {
  const { t } = useTranslation();
  const { socialStyles: social, styles } = useTheme();
  const [selectedTab, setSelectedTab] = useState('add');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [requests, setRequests] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingRequests, setIsLoadingRequests] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  async function loadRequests() {
    setIsLoadingRequests(true);
    setError('');
    try {
      const data = await authApi.getFriendRequests();
      setRequests(data.requests);
    } catch (loadError) {
      setError(loadError.message || t('errors.loadFriendRequests'));
    } finally {
      setIsLoadingRequests(false);
    }
  }

  useEffect(() => { loadRequests(); }, []);
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) { setResults([]); setIsSearching(false); return undefined; }
    let active = true;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      setError('');
      try {
        const data = await authApi.searchFighters(trimmed);
        if (active) setResults(data.users);
      } catch (searchError) {
        if (active) setError(searchError.message || t('errors.searchFailed'));
      } finally {
        if (active) setIsSearching(false);
      }
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);

  async function addFriend(fighter) {
    setBusyId(fighter.character_id);
    setError('');
    try {
      await authApi.sendFriendRequest(fighter.character_id);
      setResults((current) => current.map((item) => item.character_id === fighter.character_id ? { ...item, relationship: 'outgoing' } : item));
    } catch (sendError) {
      setError(sendError.message || t('errors.sendRequest'));
    } finally {
      setBusyId(null);
    }
  }

  async function respond(request, action) {
    setBusyId(request.id);
    setError('');
    try {
      await authApi.respondToFriendRequest(request.id, action);
      setRequests((current) => current.filter((item) => item.id !== request.id));
    } catch (responseError) {
      setError(responseError.message || t('errors.updateRequest'));
    } finally {
      setBusyId(null);
    }
  }

  const addContent = <><SocialSearchField onChangeText={setQuery} placeholder={t('social.searchFighter')} value={query} />{error ? <Text style={styles.error}>{error}</Text> : null}{isSearching ? <LoadingState /> : query.trim() && !results.length ? <View style={social.state}><Text style={social.stateText}>{t('social.noFighters')}</Text></View> : query.trim() ? <FlatList contentContainerStyle={social.searchResults} data={results} keyExtractor={(item) => item.character_id} keyboardShouldPersistTaps="handled" renderItem={({ item }) => <FighterActionCard fighter={item} isSending={busyId === item.character_id} onAdd={() => addFriend(item)} />} showsVerticalScrollIndicator={false} /> : null}</>;
  const requestContent = error ? <ErrorState message={error} onRetry={loadRequests} /> : isLoadingRequests ? <LoadingState /> : !requests.length ? <View style={social.state}><Text style={social.stateTitle}>{t('social.noRequestsTitle')}</Text><Text style={social.stateText}>{t('social.noRequestsText')}</Text></View> : <FlatList contentContainerStyle={social.listContent} data={requests} keyExtractor={(item) => item.id} renderItem={({ item }) => <RequestCard isResponding={busyId === item.id} onRespond={(action) => respond(item, action)} request={item} />} showsVerticalScrollIndicator={false} />;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={social.detailSafeArea}>
      <View style={social.detailPage}>
        <View style={social.detailHeader}><BackButton onPress={onBack} style={social.backButton} /><Text style={social.detailTitle}>{t('social.friends')}</Text><View style={social.headerSpacer} /></View>
        <TabSet badges={{ accept: requests.length }} onSelect={(tab) => { setSelectedTab(tab); setError(''); }} options={[{ id: 'add', label: t('social.addFriends') }, { id: 'accept', label: t('social.acceptFriends') }]} selected={selectedTab} />
        <View style={social.content}>{selectedTab === 'add' ? addContent : requestContent}</View>
      </View>
    </SafeAreaView>
  );
}

export function ChatScreen({ friend: initialFriend, onBack, onOpenSettings }) {
  const { locale, t } = useTranslation();
  const { colors, socialStyles: social, styles } = useTheme();
  const [conversation, setConversation] = useState(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const listRef = useRef(null);

  async function loadMessages({ quiet = false } = {}) {
    if (!quiet) setIsLoading(true);
    try {
      const data = await authApi.getDirectMessages(initialFriend.user_id);
      setConversation(data);
      if (!quiet) setError('');
    } catch (loadError) {
      if (!quiet) setError(loadError.message || t('errors.loadChat'));
    } finally {
      if (!quiet) setIsLoading(false);
    }
  }

  useEffect(() => {
    loadMessages();
    const timer = setInterval(() => loadMessages({ quiet: true }), 4000);
    return () => clearInterval(timer);
  }, [initialFriend.user_id]);

  async function sendMessage() {
    const body = draft.trim();
    if (!body || isSending) return;
    setIsSending(true);
    setError('');
    try {
      const data = await authApi.sendDirectMessage(initialFriend.user_id, body);
      setConversation((current) => current ? { ...current, messages: [...current.messages, data.message] } : current);
      setDraft('');
    } catch (sendError) {
      setError(sendError.message || t('errors.sendMessage'));
    } finally {
      setIsSending(false);
    }
  }

  const friend = conversation?.friend || initialFriend;
  return (
    <SafeAreaView edges={['top', 'bottom']} style={social.chatSafeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={social.chatPage}>
        <View style={social.chatHeader}><BackButton onPress={onBack} style={social.backButton} /><View style={social.chatIdentity}><Text numberOfLines={1} style={social.chatName}>{friend.name}</Text><Text style={social.chatClass}>{t(`class.${friend.fighter_class}`)}</Text></View><Pressable accessibilityLabel={t('social.friendSettings', { name: friend.name })} accessibilityRole="button" onPress={() => onOpenSettings(friend)} style={({ pressed }) => [social.headerAvatarButton, pressed && styles.buttonPressed]}><FighterAvatar header /></Pressable></View>
        {isLoading ? <LoadingState /> : error && !conversation ? <ErrorState message={error} onRetry={loadMessages} /> : <FlatList contentContainerStyle={social.messagesContent} data={conversation?.messages || []} keyExtractor={(item) => item.id} onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })} ref={listRef} renderItem={({ item }) => { const own = item.sender_user_id === conversation.currentUserId; return <View style={[social.messageRow, own && social.ownMessageRow]}><View style={[social.messageBubble, own && social.ownMessageBubble]}><Text style={[social.messageText, own && social.ownMessageText]}>{item.body}</Text><Text style={[social.messageTime, own && social.ownMessageTime]}>{formatMessageTime(item.created_at, locale)}</Text></View></View>; }} showsVerticalScrollIndicator={false} />}
        {error && conversation ? <Text style={social.inlineError}>{error}</Text> : null}
        <View style={social.composer}><TextInput maxLength={1000} multiline onChangeText={setDraft} placeholder={t('common.message')} placeholderTextColor={colors.muted} style={social.composerInput} value={draft} /><Pressable accessibilityRole="button" disabled={!draft.trim() || isSending} onPress={sendMessage} style={[social.sendButton, (!draft.trim() || isSending) && social.sendButtonDisabled]}>{isSending ? <ActivityIndicator color={colors.white} size="small" /> : <Text style={social.sendText}>{t('common.send')}</Text>}</Pressable></View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
