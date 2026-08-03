import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { authApi } from '../api/auth';
import { BattleFighter } from '../components/battle/BattleFighter';
import { styles } from '../styles/appStyles';
import { palette } from '../theme/palette';
import { getDeviceTimeZone } from '../utils/device';

function describeBattleAction(action, playerName, opponentName) {
  if (!action) return 'Battle ready';
  const actor = action.actor === 'player' ? playerName : opponentName;
  const target = action.target === 'player' ? playerName : opponentName;
  if (action.type === 'skill') return `${actor} uses Skill ${action.skill}`;
  if (action.dodged) return `${actor} attacks, but ${target} evades`;
  return `${actor} attacks dealing ${action.damage} damage`;
}

export function BattleScreen({ onBack, onBattleStarted, onCompleted }) {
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
    } catch (loadError) { setError(loadError.message || 'Unable to prepare the battle.'); } finally { setIsLoading(false); }
  }

  useEffect(() => { loadBattlePreview(); }, []);
  useEffect(() => {
    if (!player || !opponent) return undefined;
    const steps = ['3', '2', '1', 'Start!']; let stepIndex = 0;
    setCountdown(steps[0]); setIsCountdownComplete(false); setIsBattleStarted(false);
    const timer = setInterval(() => { stepIndex += 1; if (stepIndex < steps.length) setCountdown(steps[stepIndex]); else { clearInterval(timer); setIsCountdownComplete(true); } }, 850);
    return () => clearInterval(timer);
  }, [player, opponent]);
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

  if (isLoading && !player) return <SafeAreaView style={styles.loadingScreen}><ActivityIndicator color={palette.red} size="large" /></SafeAreaView>;
  const currentAction = isBattleStarted ? battle?.turns?.[currentActionIndex] : null;
  const turnDescription = isCountdownComplete && !isBattleStarted ? 'The battle starts now!' : describeBattleAction(currentAction, player?.character?.name || 'Fighter', opponent?.character?.name || 'Opponent');
  return <SafeAreaView style={styles.battleSafeArea} edges={['top', 'bottom']}><View style={styles.battleContent}>
    <View style={styles.battleTopBar}><Pressable accessibilityRole="button" onPress={onBack}><Text style={styles.backButtonText}>Back</Text></Pressable><Text style={styles.battleTitle}>Battle preview</Text><View style={styles.battleTopSpacer} /></View>
    {player && opponent ? <><View style={styles.battleTurnPanel}><Text style={styles.battleTurnLabel}>{currentAction ? `TURN ${currentAction.turn}` : 'BATTLE'}</Text><Text accessibilityLiveRegion="polite" numberOfLines={2} selectable style={styles.battleTurnText}>{turnDescription}</Text></View><BattleFighter fighter={player} combatState={currentAction?.state?.player} /><View style={styles.battleDivider} /><BattleFighter fighter={opponent} combatState={currentAction?.state?.opponent} isOpponent /></> : <View style={styles.battleError}><Text selectable style={styles.error}>{error || 'Unable to prepare the battle.'}</Text><Pressable accessibilityRole="button" onPress={loadBattlePreview}><Text style={styles.retryText}>Retry</Text></Pressable></View>}
    {player && opponent && !isCountdownComplete ? <View accessibilityViewIsModal style={styles.countdownOverlay}><BlurView intensity={100} tint="extraLight" style={styles.countdownBlur} /><View style={styles.countdownWash} /><View style={styles.countdownIdentityStack}><Text selectable style={styles.countdownName}>{player.character?.name || 'Fighter'}</Text><Text selectable style={styles.countdownClass}>{player.character?.fighter_class || 'warrior'}</Text><Text style={styles.countdownVersus}>VS</Text><Text selectable style={styles.countdownClass}>{opponent.character?.fighter_class || 'warrior'}</Text><Text selectable style={styles.countdownName}>{opponent.character?.name || 'Opponent'}</Text></View><View style={styles.countdownCounter}><Text accessibilityLiveRegion="polite" style={[styles.countdownNumber, countdown === 'Start!' && styles.countdownStart]}>{countdown}</Text></View></View> : null}
  </View></SafeAreaView>;
}
