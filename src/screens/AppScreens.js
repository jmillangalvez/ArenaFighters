import { useEffect, useState } from 'react';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { BlurView } from 'expo-blur';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { ItemPreview } from '../components/items/item-preview';
import { BackButton } from '../components/navigation/back-button';
import { fighterClasses, equipmentSlots } from '../constants/game';
import { useTranslation } from '../i18n/i18n';
import { styles } from '../styles/appStyles';
import { palette } from '../theme/palette';
import { useTheme } from '../theme/theme-provider';
import { formatItemBonuses, getCharacterStats } from '../utils/character';
import { getDeviceTimeZone } from '../utils/device';

WebBrowser.maybeCompleteAuthSession();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const googleConfiguration = { webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID, iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID, androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID };
function validateEmail(email, t) { if (!email.trim()) return t('auth.emailRequired'); if (!emailPattern.test(email.trim())) return t('auth.emailInvalid'); return null; }
function validatePassword(password, isExistingUser, t) { if (!password) return t('auth.passwordRequired'); if (!isExistingUser && password.length < 6) return t('auth.passwordLength'); return null; }

function GoogleAuthButton({ isSubmitting, onComplete, onError }) {
  const { t } = useTranslation();
  const { styles } = useTheme();
  const [request, , promptAsync] = Google.useIdTokenAuthRequest(googleConfiguration);

  async function handlePress() {
    if (!request) {
      onError(t('auth.googlePreparing'));
      return;
    }
    let result;
    try {
      result = await promptAsync();
    } catch {
      onError(t('auth.googleFailed'));
      return;
    }
    if (result.type !== 'success') return;
    const identityToken = result.authentication?.idToken || result.params?.id_token;
    if (!identityToken) {
      onError(t('auth.googleToken'));
      return;
    }
    onComplete(() => authApi.signupWithGoogle(identityToken));
  }

  return (
    <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={handlePress} style={styles.socialButton}>
      <Text style={styles.socialButtonText}>{t('auth.googleContinue')}</Text>
    </Pressable>
  );
}

function CharacterCreationScreen({ onCharacterCreated }) {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const [name, setName] = useState('');
  const [fighterClass, setFighterClass] = useState(fighterClasses[0].id);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const selectedClass = fighterClasses.find((option) => option.id === fighterClass);

  async function createCharacter() {
    const trimmedName = name.trim();
    if (trimmedName.length < 3 || trimmedName.length > 20) {
      setError(t('characterCreation.nameLengthError'));
      return;
    }
    if (!/^[\p{L}\p{N}_ -]+$/u.test(trimmedName)) {
      setError(t('characterCreation.nameCharactersError'));
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const { character } = await authApi.createCharacter(trimmedName, fighterClass);
      onCharacterCreated(character);
    } catch (creationError) {
      setError(creationError.message || t('characterCreation.createError'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.characterContent} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{t('characterCreation.eyebrow')}</Text>
          <Text style={styles.title}>{t('characterCreation.title')}</Text>
        </View>
        <View style={styles.previewCard}>
          <View style={[styles.avatarPreview, { backgroundColor: selectedClass.color }]}>
            <Text style={styles.avatarSymbol}>{selectedClass.symbol}</Text>
          </View>
          <Text selectable style={styles.previewName}>{name.trim() || t('characterCreation.defaultName')}</Text>
          <Text style={styles.previewAppearance}>{t(selectedClass.labelKey)}</Text>
        </View>
        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>{t('characterCreation.nameLabel')}</Text>
            <TextInput autoCapitalize="words" maxLength={20} onChangeText={setName} placeholder={t('characterCreation.namePlaceholder')} placeholderTextColor={colors.muted} style={styles.input} value={name} />
            <Text style={styles.fieldHint}>{t('characterCreation.nameHint')}</Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>{t('characterCreation.classLabel')}</Text>
            <View style={styles.appearanceGrid}>
              {fighterClasses.map((option) => {
                const isSelected = option.id === fighterClass;
                return (
                  <Pressable accessibilityLabel={t('characterCreation.selectClass', { className: t(option.labelKey) })} accessibilityRole="button" disabled={isSubmitting} key={option.id} onPress={() => setFighterClass(option.id)} style={[styles.appearanceOption, isSelected && styles.appearanceOptionSelected]}>
                    <View style={[styles.appearanceSwatch, { backgroundColor: option.color }]}><Text style={styles.appearanceSymbol}>{option.symbol}</Text></View>
                    <Text style={[styles.appearanceLabel, isSelected && styles.appearanceLabelSelected]}>{t(option.labelKey)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          {error ? <Text selectable style={styles.error}>{error}</Text> : null}
          <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={createCharacter} style={({ pressed }) => [styles.primaryButton, (pressed || isSubmitting) && styles.buttonPressed]}>
            {isSubmitting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryButtonText}>{t('characterCreation.create')}</Text>}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function TutorialScreen({ character, onTutorialCompleted }) {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function completeTutorial() {
    setError('');
    setIsSubmitting(true);
    try {
      const { character: updatedCharacter } = await authApi.completeTutorial();
      onTutorialCompleted(updatedCharacter);
    } catch (completionError) {
      setError(completionError.message || t('tutorial.error'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.tutorialContent}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{t('tutorial.created')}</Text>
          <Text selectable style={styles.successTitle}>{t('tutorial.welcome', { name: character.name })}</Text>
        </View>
        <View style={styles.tutorialCard}>
          <Text style={styles.tutorialStep}>{t('tutorial.firstFight')}</Text>
          <Text selectable style={styles.tutorialTitle}>{t('tutorial.enterArena')}</Text>
          <Text selectable style={styles.successText}>{t('tutorial.description')}</Text>
          <View style={styles.tutorialRule}>
            <Text style={styles.tutorialRuleText}>{t('tutorial.ready')}</Text>
          </View>
        </View>
        {error ? <Text selectable style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityLabel={t('tutorial.continueAccessibility')} accessibilityRole="button" disabled={isSubmitting} onPress={completeTutorial} style={({ pressed }) => [styles.primaryButton, (pressed || isSubmitting) && styles.buttonPressed]}>
          {isSubmitting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryButtonText}>{t('tutorial.continue')}</Text>}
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
    <View style={styles.battleTopBar}><BackButton onPress={onBack} /><Text style={styles.battleTitle}>Battle preview</Text><View style={styles.battleTopSpacerAligned} /></View>
    {player && opponent ? <><View style={styles.battleTurnPanel}><Text style={styles.battleTurnLabel}>{currentAction ? `TURN ${currentAction.turn}` : 'BATTLE'}</Text><Text accessibilityLiveRegion="polite" numberOfLines={2} selectable style={styles.battleTurnText}>{turnDescription}</Text></View><BattleFighter fighter={player} combatState={currentAction?.state?.player} /><View style={styles.battleDivider} /><BattleFighter fighter={opponent} combatState={currentAction?.state?.opponent} isOpponent /></> : <View style={styles.battleError}><Text selectable style={styles.error}>{error || 'Unable to prepare the battle.'}</Text><Pressable accessibilityRole="button" onPress={loadBattlePreview}><Text style={styles.retryText}>Retry</Text></Pressable></View>}
    {player && opponent && !isCountdownComplete ? <View accessibilityViewIsModal style={styles.countdownOverlay}><BlurView intensity={100} tint="extraLight" style={styles.countdownBlur} /><View style={styles.countdownWash} /><View style={styles.countdownIdentityStack}><Text selectable style={styles.countdownName}>{player.character?.name || 'Fighter'}</Text><Text selectable style={styles.countdownClass}>{player.character?.fighter_class || 'warrior'}</Text><Text style={styles.countdownVersus}>VS</Text><Text selectable style={styles.countdownClass}>{opponent.character?.fighter_class || 'warrior'}</Text><Text selectable style={styles.countdownName}>{opponent.character?.name || 'Opponent'}</Text></View><View style={styles.countdownCounter}><Text accessibilityLiveRegion="polite" style={[styles.countdownNumber, countdown === 'Start!' && styles.countdownStart]}>{countdown}</Text></View></View> : null}
  </View></SafeAreaView>;
}

function BattleSummaryScreen({ summary, onContinue }) {
  const { t } = useTranslation();
  const { styles } = useTheme();
  const character = summary.character || {};
  const progress = Math.max(0, Math.min(summary.levelProgress?.percent ?? 0, 100));
  const isVictory = summary.winner === 'player';
  const experienceDetails = summary.experienceToNextLevel > 0
    ? `${character.experience}/${summary.experienceToNextLevel} EXP`
    : t('common.maxLevel');

  return <SafeAreaView style={styles.summarySafeArea} edges={['top', 'bottom']}><View style={styles.summaryContent}>
    <View style={styles.summaryHeader}><Text selectable style={[styles.summaryOutcome, !isVictory && styles.summaryDefeat]}>{t(isVictory ? 'summary.victory' : 'summary.defeat')}</Text><Text selectable ellipsizeMode="tail" numberOfLines={1} style={styles.summaryName}>{character.name || t('common.fighter')}</Text><Text selectable style={styles.profileClass}>{t(`class.${character.fighter_class || 'warrior'}`)}</Text></View>
    <View style={styles.summaryRewards}><View style={styles.summaryLevelRow}><Text style={styles.summaryLabel}>{t('common.level')}</Text><Text selectable style={styles.summaryLevel}>{character.level ?? 1}</Text></View><Text selectable style={styles.summaryExperienceGain}>+{summary.experienceAwarded ?? 0} EXP</Text><View accessibilityLabel={t('home.experienceAccessibility')} style={styles.summaryExperienceTrack}><View style={[styles.experienceFill, { width: `${progress}%` }]} /></View><Text selectable style={summary.leveledUp ? styles.summaryLevelUp : styles.summaryExperienceDetails}>{summary.leveledUp ? t('summary.levelUp') : experienceDetails}</Text><View style={styles.summaryGold}><Text style={styles.summaryLabel}>{t('summary.goldObtained')}</Text><Text selectable style={styles.summaryGoldValue}>+{summary.goldAwarded ?? 0}</Text></View></View>
    <Pressable accessibilityRole="button" onPress={onContinue} style={({ pressed }) => [styles.summaryContinue, pressed && styles.buttonPressed]}><Text style={styles.summaryContinueText}>{t('common.continue')}</Text></Pressable>
  </View></SafeAreaView>;
}

function EquipmentSelectionScreen({ gear, onBack, onViewItem }) {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const [items, setItems] = useState([]); const [equippedItem, setEquippedItem] = useState(null); const [error, setError] = useState(''); const [isLoading, setIsLoading] = useState(true);
  async function loadItems() { setError(''); setIsLoading(true); try { const result = await authApi.getCompatibleInventory(gear); setItems(result.items); setEquippedItem(result.equippedItem); } catch (loadError) { setError(loadError.message || t('errors.loadInventory')); } finally { setIsLoading(false); } }
  useEffect(() => { loadItems(); }, [gear]);
  const title = t(`gear.${gear}`);
  const alternatives = items.filter((item) => item.id !== equippedItem?.id);

  return <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}><View style={styles.selectionContent}>
    <View style={styles.selectionHeader}><BackButton onPress={onBack} /><Text style={styles.pageTitle}>{title}</Text></View>
    {isLoading ? <View style={styles.selectionLoading}><ActivityIndicator color={colors.red} size="large" /></View> : <>
      <View style={styles.currentEquipment}><Text style={styles.currentEquipmentLabel}>{t('equipment.equipped')}</Text>{equippedItem ? <ItemPreview item={equippedItem} onPress={() => onViewItem(equippedItem, { readOnly: true })} trailingText={`${equippedItem.price ?? 0} G`} /> : <Text selectable style={styles.inventoryEffect}>{t('equipment.noneEquipped', { gear: title.toLocaleLowerCase() })}</Text>}</View>
      <View style={styles.selectionDivider} />
      <ScrollView style={styles.inventoryScroll} contentContainerStyle={styles.inventoryList}>
        {alternatives.map((item) => <ItemPreview item={item} key={item.id} onPress={() => onViewItem(item)} trailingText={`${item.price ?? 0} G`} />)}
        {!alternatives.length ? <Text selectable style={styles.successText}>{t('equipment.noAlternatives', { gear: title.toLocaleLowerCase() })}</Text> : null}
      </ScrollView>
    </>}
    {error ? <View style={styles.selectionError}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadItems}><Text style={styles.retryText}>{t('common.retry')}</Text></Pressable></View> : null}
  </View></SafeAreaView>;
}

function LevelUpScreen({ character: initialCharacter, onCompleted }) {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const [profile, setProfile] = useState(null); const [selectedStat, setSelectedStat] = useState(null); const [error, setError] = useState(''); const [isLoading, setIsLoading] = useState(true); const [isSubmitting, setIsSubmitting] = useState(false);
  async function loadProfile() { setError(''); setIsLoading(true); try { setProfile(await authApi.getCharacterProfile()); } catch (loadError) { setError(loadError.message || t('errors.loadStats')); } finally { setIsLoading(false); } }
  useEffect(() => { loadProfile(); }, []);
  const character = profile?.character || initialCharacter;
  const options = profile?.levelUpOptions || [];
  const chosenOption = options.find((option) => option.key === selectedStat);
  async function confirmUpgrade() { if (!chosenOption) return; setError(''); setIsSubmitting(true); try { const result = await authApi.upgradeStat(chosenOption.key); onCompleted(result.character); } catch (upgradeError) { setError(upgradeError.message || t('errors.upgradeStat')); } finally { setIsSubmitting(false); } }

  return <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}><View style={styles.levelUpContent}>
    <View style={styles.levelUpHeader}><Text selectable ellipsizeMode="tail" numberOfLines={1} style={styles.levelUpName}>{character?.name || t('common.fighter')}</Text><Text selectable style={styles.profileClass}>{t(`class.${character?.fighter_class || 'warrior'}`)}</Text><Text style={styles.levelUpSubtitle}>{t('levelUp.subtitle')}</Text></View>
    {isLoading ? <View style={styles.selectionLoading}><ActivityIndicator color={colors.red} size="large" /></View> : <ScrollView style={styles.levelUpScroll} contentContainerStyle={styles.levelUpStats}>
      {options.map((option) => { const isSelected = selectedStat === option.key; const shouldDim = Boolean(selectedStat && !isSelected); return <Pressable accessibilityRole="button" accessibilityState={{ disabled: option.isMaxed, selected: isSelected }} disabled={isSubmitting || option.isMaxed} key={option.key} onPress={() => setSelectedStat(option.key)} style={({ pressed }) => [styles.levelStatRow, isSelected && styles.levelStatRowSelected, (option.isMaxed || shouldDim) && styles.levelStatRowDisabled, pressed && styles.buttonPressed]}><View><Text selectable style={styles.levelStatName}>{t(`stat.${option.key}`)}</Text><Text selectable style={styles.levelStatValue}>{option.value}</Text></View><Text style={[styles.upgradeIndicator, option.isMaxed && styles.maxedIndicator]}>{option.isMaxed ? t('common.maxed') : `+${option.amount}`}</Text></Pressable>; })}
    </ScrollView>}
    {error ? <View style={styles.selectionError}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadProfile}><Text style={styles.retryText}>{t('common.retry')}</Text></Pressable></View> : null}
    <Pressable accessibilityRole="button" disabled={isLoading || isSubmitting || !chosenOption} onPress={confirmUpgrade} style={({ pressed }) => [styles.unequipButton, (!chosenOption || pressed || isLoading || isSubmitting) && styles.buttonPressed]}>{isSubmitting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.unequipText}>{t('levelUp.button')}</Text>}</Pressable>
  </View></SafeAreaView>;
}

function AccountSettingsScreen({ user, character, onOpenCharacterHistory, onOpenLanguage, onOpenTheme, onSignedOut }) {
  const { language, t } = useTranslation();
  const { colors, styles, theme } = useTheme();
  const [error, setError] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function signOut() {
    setError('');
    setIsSigningOut(true);
    try {
      await authApi.clearSession();
      onSignedOut();
    } catch {
      setError(t('errors.signOut'));
      setIsSigningOut(false);
    }
  }

  return (
    <SafeAreaView style={styles.settingsSafeArea} edges={['top']}>
      <View style={styles.settingsPage}>
        <View style={styles.settingsTopContent}>
          <View style={styles.settingsHeader}>
          <Text style={styles.eyebrow}>{t('account.eyebrow')}</Text>
          <Text style={styles.successTitle}>{t('common.settings')}</Text>
          </View>
          <View style={styles.settingsCard}>
            <View style={styles.settingsRow}>
              <Text style={styles.settingsLabel}>{t('common.email')}</Text>
              <Text selectable style={styles.settingsValue}>{user.email}</Text>
            </View>
            {character ? <View style={styles.settingsRow}>
              <Text style={styles.settingsLabel}>{t('common.fighter')}</Text>
              <Text selectable style={styles.settingsValue}>{character.name}</Text>
            </View> : null}
          </View>
          <Pressable accessibilityRole="button" onPress={onOpenCharacterHistory} style={({ pressed }) => [styles.settingsHistoryButton, pressed && styles.buttonPressed]}>
            <Text style={styles.settingsHistoryButtonText}>{t('account.characterHistory')}</Text>
            <Text accessible={false} style={styles.settingsHistoryButtonIcon}>›</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onOpenLanguage} style={({ pressed }) => [styles.settingsHistoryButton, pressed && styles.buttonPressed]}>
            <Text style={styles.settingsHistoryButtonText}>{t('language.button')}</Text>
            <View style={styles.settingsRowValue}><Text style={styles.settingsLanguageValue}>{t(language === 'es' ? 'language.spanish' : 'language.english')}</Text><Text accessible={false} style={styles.settingsHistoryButtonIcon}>›</Text></View>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onOpenTheme} style={({ pressed }) => [styles.settingsHistoryButton, pressed && styles.buttonPressed]}>
            <Text style={styles.settingsHistoryButtonText}>{t('theme.button')}</Text>
            <View style={styles.settingsRowValue}><Text style={styles.settingsLanguageValue}>{t(theme === 'dark' ? 'theme.dark' : 'theme.light')}</Text><Text accessible={false} style={styles.settingsHistoryButtonIcon}>›</Text></View>
          </Pressable>
          {error ? <Text selectable style={styles.error}>{error}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" disabled={isSigningOut} onPress={signOut} style={({ pressed }) => [styles.settingsSignOutButton, (pressed || isSigningOut) && styles.buttonPressed]}>
          {isSigningOut ? <ActivityIndicator color={colors.white} /> : <Text style={styles.settingsSignOutText}>{t('account.signOut')}</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function AuthenticationScreen({ initialError, onAuthenticated }) {
  const { t } = useTranslation();
  const { colors, isDark, styles } = useTheme();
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
      setError(authenticationError.message || t('errors.signIn'));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleEmailContinue() {
    const validationError = validateEmail(email, t);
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
      setError(emailError.message || t('auth.emailCheck'));
    } finally {
      setIsSubmitting(false);
    }
  }

  function handlePasswordSubmit() {
    const validationError = validatePassword(password, isExistingUser, t);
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
      if (appleError.code !== 'ERR_REQUEST_CANCELED') setError(t('auth.appleFailed'));
      return;
    }
    if (!credential.identityToken) {
      setError(t('auth.appleToken'));
      return;
    }
    completeAuthentication(() => authApi.signupWithApple(credential.identityToken, credential.email));
  }

  function chooseAnotherEmail() {
    setStep('email');
    setError('');
    setPassword('');
  }

  const passwordTitle = t(isExistingUser ? 'auth.welcomeBack' : 'auth.createAccountTitle');
  const actionLabel = t(isExistingUser ? 'auth.signIn' : 'auth.createAccount');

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
              <Text style={styles.label}>{t('common.email')}</Text>
              <TextInput autoCapitalize="none" autoComplete="email" keyboardType="email-address" onChangeText={setEmail} placeholder="fighter@example.com" placeholderTextColor={colors.muted} style={styles.input} textContentType="emailAddress" value={email} />
            </View> : <>
              <View style={styles.emailSummary}>
                <Text selectable style={styles.emailSummaryText}>{email}</Text>
                <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={chooseAnotherEmail}><Text style={styles.changeEmailText}>{t('auth.change')}</Text></Pressable>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>{t('auth.password')}</Text>
                <TextInput autoComplete={isExistingUser ? 'current-password' : 'new-password'} autoFocus onChangeText={setPassword} placeholder={t(isExistingUser ? 'auth.yourPassword' : 'auth.passwordPlaceholder')} placeholderTextColor={colors.muted} secureTextEntry style={styles.input} textContentType={isExistingUser ? 'password' : 'newPassword'} value={password} />
              </View>
            </>}
            {error ? <Text selectable style={styles.error}>{error}</Text> : null}
            <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={step === 'email' ? handleEmailContinue : handlePasswordSubmit} style={({ pressed }) => [styles.primaryButton, (pressed || isSubmitting) && styles.buttonPressed]}>
              {isSubmitting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryButtonText}>{step === 'email' ? t('auth.enterArena') : actionLabel}</Text>}
            </Pressable>
            {step === 'email' ? <>
              <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>{t('auth.or')}</Text><View style={styles.dividerLine} /></View>
              {googleClientId ? (
                <GoogleAuthButton isSubmitting={isSubmitting} onComplete={completeAuthentication} onError={setError} />
              ) : (
                <View style={[styles.socialButton, styles.disabledButton]}><Text style={styles.disabledButtonText}>{t('auth.googlePending')}</Text></View>
              )}
              {appleAvailable ? <AppleAuthentication.AppleAuthenticationButton buttonStyle={isDark ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK} buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE} cornerRadius={12} onPress={handleAppleSubmit} style={styles.appleButton} /> : null}
            </> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export { CharacterCreationScreen, TutorialScreen, BattleSummaryScreen, EquipmentSelectionScreen, LevelUpScreen, AccountSettingsScreen, AuthenticationScreen };
