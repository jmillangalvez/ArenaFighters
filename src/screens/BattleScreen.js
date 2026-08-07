import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { authApi } from '../api/auth';
import { BattleFighter } from '../components/battle/BattleFighter';
import { BackButton } from '../components/navigation/back-button';
import { useTranslation } from '../i18n/i18n';
import { getItemName } from '../i18n/game-content';
import { useTheme } from '../theme/theme-provider';
import { getDeviceTimeZone } from '../utils/device';

function describeBattleAction(action, playerName, opponentName, t) {
  if (!action) return t('battle.ready');
  const actor = action.actor === 'player' ? playerName : opponentName;
  const target = action.target === 'player' ? playerName : opponentName;
  if (action.type === 'skill') return t('battle.usesSkill', { actor, skill: getItemName({ id: action.skillId, name: action.skill, gear: 'skill' }, t) });
  if (action.dodged) return t('battle.evades', { actor, target });
  return t('battle.damage', { actor, damage: action.damage });
}

export function BattleScreen({ onBack, onBattleStarted, onCompleted }) {
  const { t } = useTranslation();
  const { colors, isDark, styles } = useTheme();
  const [player, setPlayer] = useState(null);
  const [opponent, setOpponent] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [battle, setBattle] = useState(null);
  const [summary, setSummary] = useState(null);
  const [battleAllowance, setBattleAllowance] = useState(null);
  const [currentActionIndex, setCurrentActionIndex] = useState(0);
  const [countdown, setCountdown] = useState('3');
  const [isCountdownComplete, setIsCountdownComplete] = useState(false);
  const [isBattleStarted, setIsBattleStarted] = useState(false);
  const [isResolving, setIsResolving] = useState(false);

  async function loadBattlePreview() {
    setError(''); setIsLoading(true);
    try {
      // The displayed fighter must be the pre-battle snapshot. Starting a match
      // settles rewards immediately, so this request deliberately happens first.
      const playerProfile = await authApi.getCharacterProfile();
      const battleResult = await authApi.startMatchmadeBattle(getDeviceTimeZone());
      setPlayer(playerProfile); setOpponent(battleResult.opponent); setBattle({ ...battleResult.battle, id: battleResult.battleId }); setSummary(battleResult.summary); setBattleAllowance(battleResult.battleAllowance); onBattleStarted?.(battleResult.battleAllowance);
    } catch (loadError) { setError(loadError.message || t('errors.prepareBattle')); } finally { setIsLoading(false); }
  }

  useEffect(() => { loadBattlePreview(); }, []);
  useEffect(() => {
    if (!player || !opponent) return undefined;
    const steps = ['3', '2', '1', t('battle.start')]; let stepIndex = 0;
    setCountdown(steps[0]); setIsCountdownComplete(false); setIsBattleStarted(false);
    const timer = setInterval(() => { stepIndex += 1; if (stepIndex < steps.length) setCountdown(steps[stepIndex]); else { clearInterval(timer); setIsCountdownComplete(true); } }, 850);
    return () => clearInterval(timer);
  }, [opponent, player, t]);
  useEffect(() => {
    if (!isCountdownComplete || !battle?.turns?.length) return undefined;
    setCurrentActionIndex(0); let actionTimer;
    const startTimer = setTimeout(() => { setIsBattleStarted(true); actionTimer = setInterval(() => setCurrentActionIndex((current) => Math.min(current + 1, battle.turns.length - 1)), 4000); }, 2200);
    return () => { clearTimeout(startTimer); clearInterval(actionTimer); };
  }, [battle, isCountdownComplete]);
  useEffect(() => {
    if (!isBattleStarted || !battle?.id || !battle.turns?.length || currentActionIndex !== battle.turns.length - 1 || isResolving) return undefined;
    const finishTimer = setTimeout(() => { setIsResolving(true); onCompleted(summary, battleAllowance, battle.id); }, 4000);
    return () => clearTimeout(finishTimer);
  }, [battle, battleAllowance, currentActionIndex, isBattleStarted, isResolving, onCompleted, summary]);

  if (isLoading && !player) return <SafeAreaView style={styles.loadingScreen}><ActivityIndicator color={colors.red} size="large" /></SafeAreaView>;
  const currentAction = isBattleStarted ? battle?.turns?.[currentActionIndex] : null;
  const turnDescription = isCountdownComplete && !isBattleStarted ? t('battle.startsNow') : describeBattleAction(currentAction, player?.character?.name || t('common.fighter'), opponent?.character?.name || t('common.opponent'), t);
  return (
    <View style={styles.battleScreenRoot}>
      <SafeAreaView edges={['top', 'bottom']} style={styles.battleSafeArea}>
        <View style={styles.battleContent}>
          <View style={styles.battleTopBar}><BackButton onPress={onBack} /><Text style={styles.battleTitle}>{t('battle.preview')}</Text><View style={styles.battleTopSpacerAligned} /></View>
          {player && opponent ? <><View style={styles.battleTurnPanel}><Text style={styles.battleTurnLabel}>{currentAction ? t('battle.turn', { turn: currentAction.turn }) : t('common.battle').toUpperCase()}</Text><Text accessibilityLiveRegion="polite" numberOfLines={2} selectable style={styles.battleTurnText}>{turnDescription}</Text></View><BattleFighter fighter={player} combatState={currentAction?.state?.player} /><View style={styles.battleDivider} /><BattleFighter fighter={opponent} combatState={currentAction?.state?.opponent} isOpponent /></> : <View style={styles.battleError}><Text selectable style={styles.error}>{error || t('errors.prepareBattle')}</Text><Pressable accessibilityRole="button" onPress={loadBattlePreview}><Text style={styles.retryText}>{t('common.retry')}</Text></Pressable></View>}
        </View>
      </SafeAreaView>
      {player && opponent && !isCountdownComplete ? (
        <View accessibilityViewIsModal style={styles.countdownOverlay}>
          <BlurView intensity={100} tint={isDark ? 'dark' : 'extraLight'} style={styles.countdownBlur} />
          <View style={styles.countdownWash} />
          <SafeAreaView edges={['top', 'bottom']} style={styles.countdownSafeArea}>
            <View style={styles.countdownContent}>
              <View style={styles.countdownIdentityStack}><Text selectable style={styles.countdownName}>{player.character?.name || t('common.fighter')}</Text><Text selectable style={styles.countdownClass}>{t(`class.${player.character?.fighter_class || 'warrior'}`)}</Text><Text style={styles.countdownVersus}>VS</Text><Text selectable style={styles.countdownClass}>{t(`class.${opponent.character?.fighter_class || 'warrior'}`)}</Text><Text selectable style={styles.countdownName}>{opponent.character?.name || t('common.opponent')}</Text></View>
              <View style={styles.countdownCounter}><Text accessibilityLiveRegion="polite" style={[styles.countdownNumber, countdown === t('battle.start') && styles.countdownStart]}>{countdown}</Text></View>
            </View>
          </SafeAreaView>
        </View>
      ) : null}
    </View>
  );
}
