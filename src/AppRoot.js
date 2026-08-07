import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from './api/auth';
import { ArenaHomeScreen } from './screens/ArenaHomeScreen';
import { BattleScreen } from './screens/BattleScreen';
import { CharacterHistoryScreen } from './screens/CharacterHistoryScreen';
import { MainTabPlaceholderScreen } from './screens/MainTabPlaceholderScreen';
import { LanguageScreen } from './screens/LanguageScreen';
import { ThemeScreen } from './screens/theme-screen';
import { ShopScreen } from './screens/ShopScreen';
import { ChatScreen, FriendManagementScreen, SocialScreen } from './screens/SocialScreens';
import { ClanListScreen, ClanSection, ClanSettingsScreen, CreateClanScreen } from './screens/ClanScreens';
import { UserSummaryScreen } from './screens/UserSummaryScreen';
import { ItemDetailsScreen } from './screens/ItemDetailsScreen';
import { BottomNavigation } from './components/navigation/BottomNavigation';
import {
  AccountSettingsScreen,
  AuthenticationScreen,
  BattleSummaryScreen,
  CharacterCreationScreen,
  EquipmentSelectionScreen,
  LevelUpScreen,
  TutorialScreen,
} from './screens/AppScreens';
import { useTranslation } from './i18n/i18n';
import { useTheme } from './theme/theme-provider';

export function AppRoot() {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const [isRestoring, setIsRestoring] = useState(true);
  const [session, setSession] = useState(null);
  const [restoreError, setRestoreError] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [shopTradeMode, setShopTradeMode] = useState('buy');
  const [selectedEquipmentSlot, setSelectedEquipmentSlot] = useState(null);
  const [selectedItemDetails, setSelectedItemDetails] = useState(null);
  const [showBattle, setShowBattle] = useState(false);
  const [battleSummary, setBattleSummary] = useState(null);
  const [battleAllowance, setBattleAllowance] = useState(null);
  const [isCheckingPendingBattle, setIsCheckingPendingBattle] = useState(true);
  const [socialRoute, setSocialRoute] = useState(null);
  const [socialTab, setSocialTab] = useState('friends');
  const [showCharacterHistory, setShowCharacterHistory] = useState(false);
  const [showLanguageSettings, setShowLanguageSettings] = useState(false);
  const [showThemeSettings, setShowThemeSettings] = useState(false);

  useEffect(() => {
    authApi.restoreSession()
      .then(setSession)
      .catch(() => setRestoreError('errors.restoreSession'))
      .finally(() => setIsRestoring(false));
  }, []);

  useEffect(() => {
    if (isRestoring) return undefined;
    if (!session || session.needsCharacterCreation || session.needsTutorial || battleSummary) {
      setIsCheckingPendingBattle(false);
      return undefined;
    }
    let isActive = true;
    setIsCheckingPendingBattle(true);
    authApi.getPendingBattleSummary()
      .then((pendingBattle) => {
        if (isActive && pendingBattle.summary) setBattleSummary({ ...pendingBattle.summary, battleId: pendingBattle.battleId });
      })
      .catch(() => {})
      .finally(() => { if (isActive) setIsCheckingPendingBattle(false); });
    return () => { isActive = false; };
  }, [battleSummary, isRestoring, session]);

  const shouldWaitForPendingBattle = session && !session.needsCharacterCreation && !session.needsTutorial && isCheckingPendingBattle;
  if (isRestoring || shouldWaitForPendingBattle) return <SafeAreaView style={styles.loadingScreen}><ActivityIndicator color={colors.red} size="large" /></SafeAreaView>;
  if (!session) return <AuthenticationScreen initialError={restoreError ? t(restoreError) : ''} onAuthenticated={setSession} />;
  if (session.needsCharacterCreation) return <CharacterCreationScreen onCharacterCreated={(character) => setSession((current) => ({ ...current, character, needsCharacterCreation: false, needsTutorial: true }))} />;
  if (session.needsTutorial) return <TutorialScreen character={session.character} onTutorialCompleted={(character) => setSession((current) => ({ ...current, character, needsTutorial: false }))} />;
  if (battleSummary) return <BattleSummaryScreen summary={battleSummary} onContinue={async () => { if (battleSummary.battleId) await authApi.markBattleSummaryViewed(battleSummary.battleId).catch(() => {}); setSession((current) => ({ ...current, character: battleSummary.character })); setBattleSummary(null); }} />;
  if (session.character?.pending_stat_points > 0) return <LevelUpScreen character={session.character} key={session.character.pending_stat_points} onCompleted={(character) => setSession((current) => ({ ...current, character }))} />;
  if (showBattle) return <BattleScreen onBack={() => setShowBattle(false)} onBattleStarted={setBattleAllowance} onCompleted={(summary, updatedAllowance, battleId) => { setBattleAllowance(updatedAllowance); setShowBattle(false); setBattleSummary({ ...summary, battleId }); }} />;
  if (selectedItemDetails) return <ItemDetailsScreen {...selectedItemDetails} onBack={() => setSelectedItemDetails(null)} onCharacterUpdated={(character) => setSession((current) => ({ ...current, character }))} />;
  if (selectedEquipmentSlot) return <EquipmentSelectionScreen gear={selectedEquipmentSlot} onBack={() => setSelectedEquipmentSlot(null)} onViewItem={(item, options) => setSelectedItemDetails({ action: options?.readOnly ? 'view' : 'equip', item, gold: session.character?.gold ?? 0, gear: selectedEquipmentSlot })} />;
  if (showCharacterHistory) return <CharacterHistoryScreen onBack={() => setShowCharacterHistory(false)} />;
  if (showLanguageSettings) return <LanguageScreen onBack={() => setShowLanguageSettings(false)} />;
  if (showThemeSettings) return <ThemeScreen onBack={() => setShowThemeSettings(false)} />;
  if (socialRoute?.screen === 'friends') return <FriendManagementScreen onBack={() => setSocialRoute(null)} />;
  if (socialRoute?.screen === 'chat') return <ChatScreen friend={socialRoute.friend} onBack={() => setSocialRoute(null)} onOpenSettings={(friend) => setSocialRoute({ screen: 'user-summary', source: 'friend', user: friend })} />;
  if (socialRoute?.screen === 'clan-list') return <ClanListScreen onBack={() => setSocialRoute(null)} onJoined={() => { setSocialTab('clan'); setSocialRoute(null); }} />;
  if (socialRoute?.screen === 'clan-create') return <CreateClanScreen onBack={() => setSocialRoute(null)} onCreated={() => { setSocialTab('clan'); setSocialRoute(null); }} />;
  if (socialRoute?.screen === 'clan-settings') return <ClanSettingsScreen data={socialRoute.data} onBack={() => setSocialRoute(null)} onLeft={() => { setSocialTab('clan'); setSocialRoute(null); }} />;
  if (socialRoute?.screen === 'user-summary') return <UserSummaryScreen canRemove={socialRoute.canRemove} clanId={socialRoute.clanId} mode={socialRoute.source} onActionCompleted={() => { setSocialTab(socialRoute.source === 'friend' ? 'friends' : socialRoute.source === 'clan' ? 'clan' : 'leaderboard'); setSocialRoute(null); }} onBack={() => setSocialRoute(socialRoute.source === 'friend' ? { screen: 'chat', friend: socialRoute.user } : null)} user={socialRoute.user} />;

  let content;
  if (activeTab === 'account') {
    content = <AccountSettingsScreen character={session.character} onOpenCharacterHistory={() => setShowCharacterHistory(true)} onOpenLanguage={() => setShowLanguageSettings(true)} onOpenTheme={() => setShowThemeSettings(true)} onSignedOut={() => { setActiveTab('home'); setSession(null); }} user={session.user} />;
  } else if (activeTab === 'home') {
    content = <ArenaHomeScreen initialBattleAllowance={battleAllowance} initialCharacter={session.character} onSelectEquipment={setSelectedEquipmentSlot} onStartFight={() => setShowBattle(true)} />;
  } else if (activeTab === 'shop') {
    content = <ShopScreen character={session.character} tradeMode={shopTradeMode} onTradeModeChange={setShopTradeMode} onViewItem={setSelectedItemDetails} />;
  } else if (activeTab === 'social') {
    content = <SocialScreen clanContent={<ClanSection onCreateClan={() => setSocialRoute({ screen: 'clan-create' })} onJoinClan={() => setSocialRoute({ screen: 'clan-list' })} onOpenMember={(user, clanId, canRemove) => setSocialRoute({ screen: 'user-summary', source: 'clan', user, clanId, canRemove })} onOpenSettings={(data) => setSocialRoute({ screen: 'clan-settings', data })} />} onAddFriend={() => setSocialRoute({ screen: 'friends' })} onOpenChat={(friend) => setSocialRoute({ screen: 'chat', friend })} onOpenUser={(user) => setSocialRoute({ screen: 'user-summary', source: 'leaderboard', user })} onSelectTab={setSocialTab} selectedTab={socialTab} />;
  } else {
    content = <MainTabPlaceholderScreen title={t('navigation.tournament')} />;
  }

  return <View style={styles.mainShell}>{content}<BottomNavigation activeTab={activeTab} onSelect={setActiveTab} /></View>;
}
