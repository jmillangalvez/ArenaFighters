import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from './api/auth';
import { ArenaHomeScreen } from './screens/ArenaHomeScreen';
import { BattleScreen } from './screens/BattleScreen';
import { MainTabPlaceholderScreen } from './screens/MainTabPlaceholderScreen';
import { ShopScreen } from './screens/ShopScreen';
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
import { styles } from './styles/appStyles';
import { palette } from './theme/palette';

export function AppRoot() {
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

  useEffect(() => {
    authApi.restoreSession()
      .then(setSession)
      .catch(() => setRestoreError('We could not restore your previous session. Please sign in again.'))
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
  if (isRestoring || shouldWaitForPendingBattle) return <SafeAreaView style={styles.loadingScreen}><ActivityIndicator color={palette.red} size="large" /></SafeAreaView>;
  if (!session) return <AuthenticationScreen initialError={restoreError} onAuthenticated={setSession} />;
  if (session.needsCharacterCreation) return <CharacterCreationScreen onCharacterCreated={(character) => setSession((current) => ({ ...current, character, needsCharacterCreation: false, needsTutorial: true }))} />;
  if (session.needsTutorial) return <TutorialScreen character={session.character} onTutorialCompleted={(character) => setSession((current) => ({ ...current, character, needsTutorial: false }))} />;
  if (battleSummary) return <BattleSummaryScreen summary={battleSummary} onContinue={async () => { if (battleSummary.battleId) await authApi.markBattleSummaryViewed(battleSummary.battleId).catch(() => {}); setSession((current) => ({ ...current, character: battleSummary.character })); setBattleSummary(null); }} />;
  if (session.character?.pending_stat_points > 0) return <LevelUpScreen character={session.character} key={session.character.pending_stat_points} onCompleted={(character) => setSession((current) => ({ ...current, character }))} />;
  if (showBattle) return <BattleScreen onBack={() => setShowBattle(false)} onBattleStarted={setBattleAllowance} onCompleted={(summary, updatedAllowance, battleId) => { setBattleAllowance(updatedAllowance); setShowBattle(false); setBattleSummary({ ...summary, battleId }); }} />;
  if (selectedItemDetails) return <ItemDetailsScreen {...selectedItemDetails} onBack={() => setSelectedItemDetails(null)} onCharacterUpdated={(character) => setSession((current) => ({ ...current, character }))} />;
  if (selectedEquipmentSlot) return <EquipmentSelectionScreen gear={selectedEquipmentSlot} onBack={() => setSelectedEquipmentSlot(null)} onViewItem={(item, options) => setSelectedItemDetails({ action: options?.readOnly ? 'view' : 'equip', item, gold: session.character?.gold ?? 0, gear: selectedEquipmentSlot })} />;

  let content;
  if (activeTab === 'account') {
    content = <AccountSettingsScreen character={session.character} onSignedOut={() => { setActiveTab('home'); setSession(null); }} user={session.user} />;
  } else if (activeTab === 'home') {
    content = <ArenaHomeScreen initialBattleAllowance={battleAllowance} initialCharacter={session.character} onSelectEquipment={setSelectedEquipmentSlot} onStartFight={() => setShowBattle(true)} />;
  } else if (activeTab === 'shop') {
    content = <ShopScreen character={session.character} tradeMode={shopTradeMode} onTradeModeChange={setShopTradeMode} onViewItem={setSelectedItemDetails} />;
  } else {
    content = <MainTabPlaceholderScreen title={activeTab === 'social' ? 'Social' : 'Tournament'} />;
  }

  return <View style={styles.mainShell}>{content}<BottomNavigation activeTab={activeTab} onSelect={setActiveTab} /></View>;
}
