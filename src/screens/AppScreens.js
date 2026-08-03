import { useEffect, useState } from 'react';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { BlurView } from 'expo-blur';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { fighterClasses, equipmentSlots } from '../constants/game';
import { styles } from '../styles/appStyles';
import { palette } from '../theme/palette';
import { formatItemBonuses, getCharacterStats } from '../utils/character';
import { getDeviceTimeZone } from '../utils/device';

WebBrowser.maybeCompleteAuthSession();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const googleConfiguration = { webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID, iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID, androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID };
function validateEmail(email) { if (!email.trim()) return 'Enter your email address.'; if (!emailPattern.test(email.trim())) return 'Enter a valid email address.'; return null; }
function validatePassword(password, isExistingUser) { if (!password) return 'Enter your password.'; if (!isExistingUser && password.length < 6) return 'Your password must be at least 6 characters.'; return null; }

function GoogleAuthButton({ isSubmitting, onComplete, onError }) {
  const [request, , promptAsync] = Google.useIdTokenAuthRequest(googleConfiguration);

  async function handlePress() {
    if (!request) {
      onError('Google sign-in is still preparing. Please try again in a moment.');
      return;
    }
    let result;
    try {
      result = await promptAsync();
    } catch {
      onError('Google sign-in could not be completed. Please try again.');
      return;
    }
    if (result.type !== 'success') return;
    const identityToken = result.authentication?.idToken || result.params?.id_token;
    if (!identityToken) {
      onError('Google did not return an identity token. Please try again.');
      return;
    }
    onComplete(() => authApi.signupWithGoogle(identityToken));
  }

  return (
    <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={handlePress} style={styles.socialButton}>
      <Text style={styles.socialButtonText}>Continue with Google</Text>
    </Pressable>
  );
}

function CharacterCreationScreen({ onCharacterCreated }) {
  const [name, setName] = useState('');
  const [fighterClass, setFighterClass] = useState(fighterClasses[0].id);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const selectedClass = fighterClasses.find((option) => option.id === fighterClass);

  async function createCharacter() {
    const trimmedName = name.trim();
    if (trimmedName.length < 3 || trimmedName.length > 20) {
      setError('Character name must be between 3 and 20 characters.');
      return;
    }
    if (!/^[\p{L}\p{N}_ -]+$/u.test(trimmedName)) {
      setError('Use letters, numbers, spaces, underscores, or hyphens only.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const { character } = await authApi.createCharacter(trimmedName, fighterClass);
      onCharacterCreated(character);
    } catch (creationError) {
      setError(creationError.message || 'Unable to create your character. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.characterContent} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>YOUR FIGHTER</Text>
          <Text style={styles.title}>Choose your class</Text>
        </View>
        <View style={styles.previewCard}>
          <View style={[styles.avatarPreview, { backgroundColor: selectedClass.color }]}>
            <Text style={styles.avatarSymbol}>{selectedClass.symbol}</Text>
          </View>
          <Text selectable style={styles.previewName}>{name.trim() || 'Your fighter'}</Text>
          <Text style={styles.previewAppearance}>{selectedClass.label}</Text>
        </View>
        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Character name</Text>
            <TextInput autoCapitalize="words" maxLength={20} onChangeText={setName} placeholder="Choose a name" placeholderTextColor={palette.muted} style={styles.input} value={name} />
            <Text style={styles.fieldHint}>3â€“20 characters</Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Class</Text>
            <View style={styles.appearanceGrid}>
              {fighterClasses.map((option) => {
                const isSelected = option.id === fighterClass;
                return (
                  <Pressable accessibilityLabel={`Select ${option.label}`} accessibilityRole="button" disabled={isSubmitting} key={option.id} onPress={() => setFighterClass(option.id)} style={[styles.appearanceOption, isSelected && styles.appearanceOptionSelected]}>
                    <View style={[styles.appearanceSwatch, { backgroundColor: option.color }]}><Text style={styles.appearanceSymbol}>{option.symbol}</Text></View>
                    <Text style={[styles.appearanceLabel, isSelected && styles.appearanceLabelSelected]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          {error ? <Text selectable style={styles.error}>{error}</Text> : null}
          <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={createCharacter} style={({ pressed }) => [styles.primaryButton, (pressed || isSubmitting) && styles.buttonPressed]}>
            {isSubmitting ? <ActivityIndicator color={palette.white} /> : <Text style={styles.primaryButtonText}>Create fighter</Text>}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function TutorialScreen({ character, onTutorialCompleted }) {
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function completeTutorial() {
    setError('');
    setIsSubmitting(true);
    try {
      const { character: updatedCharacter } = await authApi.completeTutorial();
      onTutorialCompleted(updatedCharacter);
    } catch (completionError) {
      setError(completionError.message || 'Unable to continue. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.tutorialContent}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>FIGHTER CREATED</Text>
          <Text selectable style={styles.successTitle}>Welcome, {character.name}</Text>
        </View>
        <View style={styles.tutorialCard}>
          <Text style={styles.tutorialStep}>YOUR FIRST FIGHT</Text>
          <Text selectable style={styles.tutorialTitle}>Enter the arena</Text>
          <Text selectable style={styles.successText}>Choose an opponent, then watch your fighter battle automatically. Win fights to earn XP and gold.</Text>
          <View style={styles.tutorialRule}>
            <Text style={styles.tutorialRuleText}>Your first arena visit is ready.</Text>
          </View>
        </View>
        {error ? <Text selectable style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityLabel="Continue to the arena" accessibilityRole="button" disabled={isSubmitting} onPress={completeTutorial} style={({ pressed }) => [styles.primaryButton, (pressed || isSubmitting) && styles.buttonPressed]}>
          {isSubmitting ? <ActivityIndicator color={palette.white} /> : <Text style={styles.primaryButtonText}>Continue to arena</Text>}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function LegacyArenaHomeScreen({ initialCharacter, onSelectEquipment, onStartFight }) {
  const [profile, setProfile] = useState({ character: initialCharacter, equipment: {} });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  async function loadProfile() {
    setError('');
    setIsLoading(true);
    try {
      const [characterProfile, battleAllowance] = await Promise.all([
        authApi.getCharacterProfile(),
        authApi.getBattleAllowance(getDeviceTimeZone()),
      ]);
      setProfile({ ...characterProfile, battleAllowance });
    } catch (profileError) {
      setError(profileError.message || 'We could not load your fighter. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    let resetTimer;
    const scheduleRefresh = () => {
      const now = new Date();
      const nextReset = new Date(now);
      nextReset.setHours(12, 0, 1, 0);
      if (nextReset <= now) nextReset.setDate(nextReset.getDate() + 1);
      resetTimer = setTimeout(() => {
        loadProfile();
        scheduleRefresh();
      }, nextReset.getTime() - now.getTime());
    };
    scheduleRefresh();
    return () => clearTimeout(resetTimer);
  }, []);

  if (isLoading && !profile.character) {
    return <SafeAreaView style={styles.loadingScreen}><ActivityIndicator color={palette.red} size="large" /></SafeAreaView>;
  }

  const character = profile.character;
  const effectiveStats = profile.stats || character || {};
  const levelProgress = Math.max(0, Math.min(profile.levelProgress?.percent ?? 0, 100));
  const characterStats = getCharacterStats(effectiveStats);
  const battleAllowance = profile.battleAllowance || { limit: 3, remaining: isLoading ? 3 : 0 };
  const canFight = !isLoading && battleAllowance.remaining > 0;
  return (
    <SafeAreaView style={styles.homeSafeArea} edges={['top', 'bottom']}>
      <View style={styles.homeContent}>
        <View style={styles.profileSheet}>
          <View style={styles.profileHeader}>
            <View style={styles.profileMetric}>
              <Text style={styles.metricLabel}>Level</Text>
              <Text selectable style={styles.metricValue}>{character?.level ?? 1}</Text>
              <View accessibilityLabel="Experience progress toward the next level" style={styles.experienceTrack}>
                <View style={[styles.experienceFill, { width: `${levelProgress}%` }]} />
              </View>
            </View>
            <View style={styles.profileIdentity}>
              <Text selectable ellipsizeMode="tail" numberOfLines={1} style={styles.profileName}>{character?.name || 'Fighter'}</Text>
              <Text selectable style={styles.profileClass}>{character?.fighter_class || 'warrior'}</Text>
            </View>
            <View style={styles.profileMetric}>
              <Text style={styles.metricLabel}>Gold</Text>
              <Text selectable style={styles.metricValue}>{character?.gold ?? 0}</Text>
            </View>
          </View>
          <View style={styles.statsSection}>
            {characterStats.map(([label, value]) => <View key={label} style={styles.statCell}>
              <Text style={styles.statLabel}>{label}</Text>
              <Text selectable style={styles.statValue}>{value}</Text>
            </View>)}
          </View>
          <View style={styles.equipmentGrid}>
            {equipmentSlots.map(([id, label]) => <Pressable accessibilityLabel={`Choose ${label}`} accessibilityRole="button" key={id} onPress={() => onSelectEquipment(id)} style={styles.equipmentCell}>
              <Text style={styles.equipmentLabel}>{label}</Text>
              <View style={styles.emptyEquipmentSlot}>
                <Text selectable style={[styles.emptySlotText, profile.equipment[id]?.name && styles.equippedSlotText]}>{profile.equipment[id]?.name || '—'}</Text>
              </View>
            </Pressable>)}
          </View>
        </View>
        {error ? <View style={styles.homeError}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadProfile}><Text style={styles.retryText}>Retry</Text></Pressable></View> : null}
        <View style={styles.fightArea}>
          <Pressable accessibilityLabel="Find an arena opponent" accessibilityRole="button" accessibilityState={{ disabled: !canFight }} disabled={!canFight} onPress={onStartFight} style={({ pressed }) => [styles.fightButton, !canFight && styles.fightButtonDisabled, pressed && styles.buttonPressed]}>
            <Text style={styles.fightButtonText}>Fight!</Text>
          </Pressable>
          <Text selectable style={styles.battleCount}>{battleAllowance.remaining}/{battleAllowance.limit} battles</Text>
        </View>
        <View style={styles.navigationReserve} />
      </View>
    </SafeAreaView>
  );
}

function BattleEquipmentRow({ equipment = {}, cooldown = 0 }) {
  return <View style={styles.battleEquipmentRow}>{equipmentSlots.map(([id, label]) => <View key={id} style={styles.battleEquipmentCell}>
    <Text style={styles.battleEquipmentLabel}>{label}</Text>
    <View style={styles.battleEquipmentSlot}><Text selectable ellipsizeMode="tail" numberOfLines={2} style={styles.battleEquipmentName}>{equipment[id]?.name || '—'}</Text></View>
    {id === 'skill' && cooldown > 0 ? <View style={styles.battleCooldownBadge}><Text selectable style={styles.battleCooldownText}>{cooldown}</Text></View> : null}
  </View>)}</View>;
}

function BattleResourceBar({ label, value, maximum, color }) {
  const safeMaximum = Math.max(maximum, 1);
  const safeValue = Math.max(0, Math.min(value, safeMaximum));
  return <View style={styles.battleResourceRow}>
    <View accessibilityLabel={`${label} ${safeValue} of ${safeMaximum}`} style={styles.battleResourceTrack}><View style={[styles.battleResourceFill, { backgroundColor: color, width: `${Math.round((safeValue / safeMaximum) * 100)}%` }]} /></View>
    <View style={styles.battleResourceValue}><Text selectable style={styles.battleResourceNumbers}>{safeValue}/{safeMaximum}</Text><Text selectable style={styles.battleResourceLabel}>{label}</Text></View>
  </View>;
}

function BattleFighter({ fighter, combatState, isOpponent = false }) {
  const buffTotals = (combatState?.buffs || []).reduce((totals, buff) => ({ ...totals, [buff.stat]: (totals[buff.stat] || 0) + buff.amount }), {});
  const statValue = (stat, fallback) => (fighter.stats?.[stat] ?? fallback) + (buffTotals[stat] || 0);
  const identity = <View style={styles.battleIdentity}>
    <View style={styles.battleIdentityName}><Text selectable ellipsizeMode="tail" numberOfLines={1} style={styles.battleName}>{fighter.character?.name || 'Fighter'}</Text><Text selectable style={styles.battleClass}>{fighter.character?.fighter_class || 'warrior'}</Text></View>
    <Text selectable style={styles.battleLevel}>LVL {fighter.character?.level ?? 1}</Text>
  </View>;
  const maximumHealth = fighter.stats?.health ?? 100;
  const maximumMana = fighter.stats?.mana ?? 100;
  const health = combatState?.hp ?? maximumHealth;
  const mana = combatState?.mana ?? maximumMana;
  const healthBar = <BattleResourceBar label="HP" value={health} maximum={maximumHealth} color={palette.red} />;
  const manaBar = <BattleResourceBar label="Mana" value={mana} maximum={maximumMana} color={palette.blue} />;
  const resourceBars = <View style={styles.battleResources}>{healthBar}{manaBar}</View>;
  const statGrid = <View style={styles.battleStats}>{[['Strength', 'strength', 20], ['Speed', 'speed', 50], ['Agility', 'agility', 10], ['Intelligence', 'intelligence', 20]].map(([label, stat, fallback]) => <View key={stat} style={styles.battleStatCell}><Text style={styles.battleStatLabel}>{label}</Text><Text selectable style={styles.battleStatValue}>{statValue(stat, fallback)}</Text><Text selectable style={styles.battleStatBoost}>{buffTotals[stat] ? `+${buffTotals[stat]}` : ' '}</Text></View>)}</View>;
  const equipmentRow = <BattleEquipmentRow equipment={fighter.equipment} cooldown={combatState?.cooldown ?? 0} />;
  return <View style={[styles.battleFighter, isOpponent && styles.battleOpponent]}>{isOpponent ? <>{equipmentRow}{statGrid}{resourceBars}{identity}</> : <>{identity}{resourceBars}{statGrid}{equipmentRow}</>}</View>;
}

function describeBattleAction(action, playerName, opponentName) {
  if (!action) return 'Battle ready';
  const actor = action.actor === 'player' ? playerName : opponentName;
  const target = action.target === 'player' ? playerName : opponentName;
  if (action.type === 'skill') return `${actor} uses Skill ${action.skill}`;
  if (action.dodged) return `${actor} attacks, but ${target} evades`;
  return `${actor} attacks dealing ${action.damage} damage`;
}

// Kept temporarily while the remaining screens are extracted in this refactor.
// The active battle screen now lives in src/screens/BattleScreen.js.
function LegacyBattleScreen({ onBack, onCompleted }) {
  const [player, setPlayer] = useState(null);
  const [opponent, setOpponent] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [battle, setBattle] = useState(null);
  const [currentActionIndex, setCurrentActionIndex] = useState(0);
  const [countdown, setCountdown] = useState('3');
  const [isCountdownComplete, setIsCountdownComplete] = useState(false);
  const [isBattleStarted, setIsBattleStarted] = useState(false);
  const [isResolving, setIsResolving] = useState(false);

  async function loadBattlePreview() {
    setError('');
    setIsLoading(true);
    try {
      const [playerProfile, battleResult] = await Promise.all([authApi.getCharacterProfile(), authApi.startMatchmadeBattle(getDeviceTimeZone())]);
      setPlayer(playerProfile);
      setOpponent(battleResult.opponent);
      setBattle({ ...battleResult.battle, id: battleResult.battleId });
    } catch (loadError) {
      setError(loadError.message || 'Unable to prepare the battle.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => { loadBattlePreview(); }, []);

  useEffect(() => {
    if (!player || !opponent) return undefined;
    const steps = ['3', '2', '1', 'Start!'];
    let stepIndex = 0;
    setCountdown(steps[stepIndex]);
    setIsCountdownComplete(false);
    setIsBattleStarted(false);
    const timer = setInterval(() => {
      stepIndex += 1;
      if (stepIndex < steps.length) {
        setCountdown(steps[stepIndex]);
        return;
      }
      clearInterval(timer);
      setIsCountdownComplete(true);
    }, 850);
    return () => clearInterval(timer);
  }, [player, opponent]);

  useEffect(() => {
    if (!isCountdownComplete || !battle?.turns?.length) return undefined;
    setCurrentActionIndex(0);
    let actionTimer;
    const startTimer = setTimeout(() => {
      setIsBattleStarted(true);
      actionTimer = setInterval(() => setCurrentActionIndex((current) => Math.min(current + 1, battle.turns.length - 1)), 4000);
    }, 2200);
    return () => {
      clearTimeout(startTimer);
      clearInterval(actionTimer);
    };
  }, [battle, isCountdownComplete]);

  useEffect(() => {
    if (!isBattleStarted || !battle?.id || !battle.turns?.length || currentActionIndex !== battle.turns.length - 1 || isResolving) return undefined;
    const finishTimer = setTimeout(async () => {
      setIsResolving(true);
      try {
        onCompleted(await authApi.resolveTestBattle(battle.id));
      } catch (resolveError) {
        setError(resolveError.message || 'Unable to finish this battle. Please try again.');
        setIsResolving(false);
      }
    }, 4000);
    return () => clearTimeout(finishTimer);
  }, [battle, currentActionIndex, isBattleStarted, isResolving, onCompleted]);

  if (isLoading && !player) return <SafeAreaView style={styles.loadingScreen}><ActivityIndicator color={palette.red} size="large" /></SafeAreaView>;

  const currentAction = isBattleStarted ? battle?.turns?.[currentActionIndex] : null;
  const turnDescription = isCountdownComplete && !isBattleStarted ? 'The battle starts now!' : describeBattleAction(currentAction, player?.character?.name || 'Fighter', opponent?.character?.name || 'Opponent');
  return <SafeAreaView style={styles.battleSafeArea} edges={['top', 'bottom']}><View style={styles.battleContent}>
    <View style={styles.battleTopBar}><Pressable accessibilityRole="button" onPress={onBack}><Text style={styles.backButtonText}>Back</Text></Pressable><Text style={styles.battleTitle}>Battle preview</Text><View style={styles.battleTopSpacer} /></View>
    {player && opponent ? <><View style={styles.battleTurnPanel}><Text style={styles.battleTurnLabel}>{currentAction ? `TURN ${currentAction.turn}` : 'BATTLE'}</Text><Text accessibilityLiveRegion="polite" numberOfLines={2} selectable style={styles.battleTurnText}>{turnDescription}</Text></View><BattleFighter fighter={player} combatState={currentAction?.state?.player} /><View style={styles.battleDivider} /><BattleFighter fighter={opponent} combatState={currentAction?.state?.opponent} isOpponent /></> : <View style={styles.battleError}><Text selectable style={styles.error}>{error || 'Unable to prepare the battle.'}</Text><Pressable accessibilityRole="button" onPress={loadBattlePreview}><Text style={styles.retryText}>Retry</Text></Pressable></View>}
    {player && opponent && !isCountdownComplete ? <View accessibilityViewIsModal style={styles.countdownOverlay}><BlurView intensity={100} tint="extraLight" style={styles.countdownBlur} /><View style={styles.countdownWash} /><View style={styles.countdownIdentityStack}><Text selectable style={styles.countdownName}>{player.character?.name || 'Fighter'}</Text><Text selectable style={styles.countdownClass}>{player.character?.fighter_class || 'warrior'}</Text><Text style={styles.countdownVersus}>VS</Text><Text selectable style={styles.countdownClass}>{opponent.character?.fighter_class || 'warrior'}</Text><Text selectable style={styles.countdownName}>{opponent.character?.name || 'Opponent'}</Text></View><View style={styles.countdownCounter}><Text accessibilityLiveRegion="polite" style={[styles.countdownNumber, countdown === 'Start!' && styles.countdownStart]}>{countdown}</Text></View></View> : null}
  </View></SafeAreaView>;
}

function BattleSummaryScreen({ summary, onContinue }) {
  const character = summary.character || {};
  const progress = Math.max(0, Math.min(summary.levelProgress?.percent ?? 0, 100));
  const isVictory = summary.winner === 'player';
  const experienceDetails = summary.experienceToNextLevel > 0
    ? `${character.experience}/${summary.experienceToNextLevel} EXP`
    : 'MAX LEVEL';

  return <SafeAreaView style={styles.summarySafeArea} edges={['top', 'bottom']}><View style={styles.summaryContent}>
    <View style={styles.summaryHeader}><Text selectable style={[styles.summaryOutcome, !isVictory && styles.summaryDefeat]}>{isVictory ? 'Victory!' : 'Defeat'}</Text><Text selectable ellipsizeMode="tail" numberOfLines={1} style={styles.summaryName}>{character.name || 'Fighter'}</Text><Text selectable style={styles.profileClass}>{character.fighter_class || 'warrior'}</Text></View>
    <View style={styles.summaryRewards}><View style={styles.summaryLevelRow}><Text style={styles.summaryLabel}>Level</Text><Text selectable style={styles.summaryLevel}>{character.level ?? 1}</Text></View><Text selectable style={styles.summaryExperienceGain}>+{summary.experienceAwarded ?? 0} EXP</Text><View accessibilityLabel="Experience progress toward the next level" style={styles.summaryExperienceTrack}><View style={[styles.experienceFill, { width: `${progress}%` }]} /></View><Text selectable style={summary.leveledUp ? styles.summaryLevelUp : styles.summaryExperienceDetails}>{summary.leveledUp ? 'Level up!' : experienceDetails}</Text><View style={styles.summaryGold}><Text style={styles.summaryLabel}>Gold obtained</Text><Text selectable style={styles.summaryGoldValue}>+{summary.goldAwarded ?? 0}</Text></View></View>
    <Pressable accessibilityRole="button" onPress={onContinue} style={({ pressed }) => [styles.summaryContinue, pressed && styles.buttonPressed]}><Text style={styles.summaryContinueText}>Continue</Text></Pressable>
  </View></SafeAreaView>;
}

function InventoryItemDetails({ item }) {
  return <>{item.gear === 'skill' ? <><Text selectable style={styles.inventorySkillMeta}>Mana {item.mana_cost} {'\u00B7'} Cooldown {item.cooldown}</Text><Text selectable style={styles.inventoryEffect}>{item.effect}</Text></> : formatItemBonuses(item.attributes) ? <Text selectable style={styles.inventoryBonuses}>{formatItemBonuses(item.attributes)}</Text> : null}</>;
}

function EquipmentSelectionScreen({ gear, onBack }) {
  const [items, setItems] = useState([]); const [equippedItem, setEquippedItem] = useState(null); const [selectedItemId, setSelectedItemId] = useState(null); const [error, setError] = useState(''); const [isLoading, setIsLoading] = useState(true); const [isSubmitting, setIsSubmitting] = useState(false);
  async function loadItems() { setError(''); setIsLoading(true); try { const result = await authApi.getCompatibleInventory(gear); setItems(result.items); setEquippedItem(result.equippedItem); setSelectedItemId(null); } catch (loadError) { setError(loadError.message || 'Unable to load your inventory.'); } finally { setIsLoading(false); } }
  useEffect(() => { loadItems(); }, [gear]);
  const title = gear.charAt(0).toUpperCase() + gear.slice(1);
  const alternatives = items.filter((item) => item.id !== equippedItem?.id);
  const selectedItem = alternatives.find((item) => item.id === selectedItemId);
  async function equipSelectedItem() { if (!selectedItem) return; setError(''); setIsSubmitting(true); try { await authApi.setEquipment(gear, selectedItem.id); onBack(); } catch (equipError) { setError(equipError.message || 'Unable to equip that item.'); } finally { setIsSubmitting(false); } }

  return <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}><View style={styles.selectionContent}>
    <View style={styles.selectionHeader}><Pressable accessibilityRole="button" onPress={onBack}><Text style={styles.backButtonText}>Back</Text></Pressable><Text style={styles.pageTitle}>{title}</Text></View>
    {isLoading ? <View style={styles.selectionLoading}><ActivityIndicator color={palette.red} size="large" /></View> : <>
      <View style={styles.currentEquipment}><Text style={styles.currentEquipmentLabel}>EQUIPPED</Text>{equippedItem ? <><Text selectable style={styles.inventoryName}>{equippedItem.name}</Text><Text selectable style={styles.inventoryMeta}>{equippedItem.fighter_class} {'\u00B7'} {equippedItem.rarity}</Text><InventoryItemDetails item={equippedItem} /></> : <Text selectable style={styles.inventoryEffect}>No {title.toLowerCase()} equipped yet.</Text>}</View>
      <View style={styles.selectionDivider} />
      <ScrollView style={styles.inventoryScroll} contentContainerStyle={styles.inventoryList}>
        {alternatives.map((item) => <Pressable accessibilityRole="button" accessibilityState={{ selected: selectedItemId === item.id }} disabled={isSubmitting} key={item.id} onPress={() => setSelectedItemId(item.id)} style={({ pressed }) => [styles.inventoryItem, selectedItemId === item.id && styles.inventoryItemSelected, pressed && styles.buttonPressed]}><Text selectable style={styles.inventoryName}>{item.name}</Text><Text selectable style={styles.inventoryMeta}>{item.fighter_class} {'\u00B7'} {item.rarity}</Text><InventoryItemDetails item={item} /></Pressable>)}
        {!alternatives.length ? <Text selectable style={styles.successText}>No alternative {gear} items yet.</Text> : null}
      </ScrollView>
    </>}
    {error ? <View style={styles.selectionError}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadItems}><Text style={styles.retryText}>Retry</Text></Pressable></View> : null}
    <Pressable accessibilityRole="button" disabled={isLoading || isSubmitting || !selectedItem} onPress={equipSelectedItem} style={({ pressed }) => [styles.unequipButton, (!selectedItem || pressed || isLoading || isSubmitting) && styles.buttonPressed]}>{isSubmitting ? <ActivityIndicator color={palette.white} /> : <Text style={styles.unequipText}>Equip {title}</Text>}</Pressable>
  </View></SafeAreaView>;
}

function LevelUpScreen({ character: initialCharacter, onCompleted }) {
  const [profile, setProfile] = useState(null); const [selectedStat, setSelectedStat] = useState(null); const [error, setError] = useState(''); const [isLoading, setIsLoading] = useState(true); const [isSubmitting, setIsSubmitting] = useState(false);
  async function loadProfile() { setError(''); setIsLoading(true); try { setProfile(await authApi.getCharacterProfile()); } catch (loadError) { setError(loadError.message || 'Unable to load your stats.'); } finally { setIsLoading(false); } }
  useEffect(() => { loadProfile(); }, []);
  const character = profile?.character || initialCharacter;
  const options = profile?.levelUpOptions || [];
  const chosenOption = options.find((option) => option.key === selectedStat);
  async function confirmUpgrade() { if (!chosenOption) return; setError(''); setIsSubmitting(true); try { const result = await authApi.upgradeStat(chosenOption.key); onCompleted(result.character); } catch (upgradeError) { setError(upgradeError.message || 'Unable to upgrade that stat.'); } finally { setIsSubmitting(false); } }

  return <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}><View style={styles.levelUpContent}>
    <View style={styles.levelUpHeader}><Text selectable ellipsizeMode="tail" numberOfLines={1} style={styles.levelUpName}>{character?.name || 'Fighter'}</Text><Text selectable style={styles.profileClass}>{character?.fighter_class || 'warrior'}</Text><Text style={styles.levelUpSubtitle}>Upgrade one of your stats.</Text></View>
    {isLoading ? <View style={styles.selectionLoading}><ActivityIndicator color={palette.red} size="large" /></View> : <ScrollView style={styles.levelUpScroll} contentContainerStyle={styles.levelUpStats}>
      {options.map((option) => { const isSelected = selectedStat === option.key; const shouldDim = Boolean(selectedStat && !isSelected); return <Pressable accessibilityRole="button" accessibilityState={{ disabled: option.isMaxed, selected: isSelected }} disabled={isSubmitting || option.isMaxed} key={option.key} onPress={() => setSelectedStat(option.key)} style={({ pressed }) => [styles.levelStatRow, isSelected && styles.levelStatRowSelected, (option.isMaxed || shouldDim) && styles.levelStatRowDisabled, pressed && styles.buttonPressed]}><View><Text selectable style={styles.levelStatName}>{option.label}</Text><Text selectable style={styles.levelStatValue}>{option.value}</Text></View><Text style={[styles.upgradeIndicator, option.isMaxed && styles.maxedIndicator]}>{option.isMaxed ? 'MAXED' : `+${option.amount}`}</Text></Pressable>; })}
    </ScrollView>}
    {error ? <View style={styles.selectionError}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadProfile}><Text style={styles.retryText}>Retry</Text></Pressable></View> : null}
    <Pressable accessibilityRole="button" disabled={isLoading || isSubmitting || !chosenOption} onPress={confirmUpgrade} style={({ pressed }) => [styles.unequipButton, (!chosenOption || pressed || isLoading || isSubmitting) && styles.buttonPressed]}>{isSubmitting ? <ActivityIndicator color={palette.white} /> : <Text style={styles.unequipText}>Level up!</Text>}</Pressable>
  </View></SafeAreaView>;
}

function AccountSettingsScreen({ user, character, onSignedOut }) {
  const [error, setError] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function signOut() {
    setError('');
    setIsSigningOut(true);
    try {
      await authApi.clearSession();
      onSignedOut();
    } catch {
      setError('We could not sign you out on this device. Please try again.');
      setIsSigningOut(false);
    }
  }

  return (
    <SafeAreaView style={styles.settingsSafeArea} edges={['top']}>
      <View style={styles.settingsPage}>
        <View style={styles.settingsTopContent}>
          <View style={styles.settingsHeader}>
          <Text style={styles.eyebrow}>ACCOUNT</Text>
          <Text style={styles.successTitle}>Settings</Text>
          </View>
          <View style={styles.settingsCard}>
            <View style={styles.settingsRow}>
              <Text style={styles.settingsLabel}>Email</Text>
              <Text selectable style={styles.settingsValue}>{user.email}</Text>
            </View>
            {character ? <View style={styles.settingsRow}>
              <Text style={styles.settingsLabel}>Fighter</Text>
              <Text selectable style={styles.settingsValue}>{character.name}</Text>
            </View> : null}
          </View>
          {error ? <Text selectable style={styles.error}>{error}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" disabled={isSigningOut} onPress={signOut} style={({ pressed }) => [styles.settingsSignOutButton, (pressed || isSigningOut) && styles.buttonPressed]}>
          {isSigningOut ? <ActivityIndicator color={palette.white} /> : <Text style={styles.settingsSignOutText}>Sign out</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function AuthenticationScreen({ initialError, onAuthenticated }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isExistingUser, setIsExistingUser] = useState(false);
  const [appleAvailable, setAppleAvailable] = useState(false);
  const googleClientId = Platform.select({
    ios: googleConfiguration.iosClientId,
    android: googleConfiguration.androidClientId,
    default: googleConfiguration.webClientId,
  });

  useEffect(() => {
    AppleAuthentication.isAvailableAsync().then(setAppleAvailable).catch(() => setAppleAvailable(false));
  }, []);

  async function completeAuthentication(action) {
    setError('');
    setIsSubmitting(true);
    try {
      onAuthenticated(await action());
    } catch (authenticationError) {
      setError(authenticationError.message || 'We could not sign you in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleEmailContinue() {
    const validationError = validateEmail(email);
    if (validationError) {
      setError(validationError);
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    setError('');
    setIsSubmitting(true);
    try {
      const { exists } = await authApi.checkEmail(normalizedEmail);
      setEmail(normalizedEmail);
      setIsExistingUser(exists);
      setStep('password');
    } catch (emailError) {
      setError(emailError.message || 'We could not check that email. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handlePasswordSubmit() {
    const validationError = validatePassword(password, isExistingUser);
    if (validationError) {
      setError(validationError);
      return;
    }
    completeAuthentication(() => isExistingUser
      ? authApi.loginWithEmail(email, password)
      : authApi.signupWithEmail(email, password));
  }

  async function handleAppleSubmit() {
    let credential;
    try {
      credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
    } catch (appleError) {
      if (appleError.code !== 'ERR_REQUEST_CANCELED') setError('Apple sign-in could not be completed. Please try again.');
      return;
    }
    if (!credential.identityToken) {
      setError('Apple did not return an identity token. Please try again.');
      return;
    }
    completeAuthentication(() => authApi.signupWithApple(credential.identityToken, credential.email));
  }

  function chooseAnotherEmail() {
    setStep('email');
    setError('');
    setPassword('');
  }

  const passwordTitle = isExistingUser ? 'Welcome back' : 'Create your account';
  const actionLabel = isExistingUser ? 'Sign in' : 'Create account';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.authHeader}>
        <Text style={styles.authBrand}>Arena Fighters</Text>
      </View>
      <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding' })} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {step === 'password' ? <View style={styles.hero}><Text style={styles.pageTitle}>{passwordTitle}</Text></View> : null}
          <View style={styles.form}>
            {step === 'email' ? <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <TextInput autoCapitalize="none" autoComplete="email" keyboardType="email-address" onChangeText={setEmail} placeholder="fighter@example.com" placeholderTextColor={palette.muted} style={styles.input} textContentType="emailAddress" value={email} />
            </View> : <>
              <View style={styles.emailSummary}>
                <Text selectable style={styles.emailSummaryText}>{email}</Text>
                <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={chooseAnotherEmail}><Text style={styles.changeEmailText}>Change</Text></Pressable>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <TextInput autoComplete={isExistingUser ? 'current-password' : 'new-password'} autoFocus onChangeText={setPassword} placeholder={isExistingUser ? 'Your password' : 'At least 6 characters'} placeholderTextColor={palette.muted} secureTextEntry style={styles.input} textContentType={isExistingUser ? 'password' : 'newPassword'} value={password} />
              </View>
            </>}
            {error ? <Text selectable style={styles.error}>{error}</Text> : null}
            <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={step === 'email' ? handleEmailContinue : handlePasswordSubmit} style={({ pressed }) => [styles.primaryButton, (pressed || isSubmitting) && styles.buttonPressed]}>
              {isSubmitting ? <ActivityIndicator color={palette.white} /> : <Text style={styles.primaryButtonText}>{step === 'email' ? 'Enter the arena' : actionLabel}</Text>}
            </Pressable>
            {step === 'email' ? <>
              <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>OR</Text><View style={styles.dividerLine} /></View>
              {googleClientId ? (
                <GoogleAuthButton isSubmitting={isSubmitting} onComplete={completeAuthentication} onError={setError} />
              ) : (
                <View style={[styles.socialButton, styles.disabledButton]}><Text style={styles.disabledButtonText}>Google sign-in setup pending</Text></View>
              )}
              {appleAvailable ? <AppleAuthentication.AppleAuthenticationButton buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK} buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE} cornerRadius={12} onPress={handleAppleSubmit} style={styles.appleButton} /> : null}
            </> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export { CharacterCreationScreen, TutorialScreen, BattleSummaryScreen, EquipmentSelectionScreen, LevelUpScreen, AccountSettingsScreen, AuthenticationScreen };
