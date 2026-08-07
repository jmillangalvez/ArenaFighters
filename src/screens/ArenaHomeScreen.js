import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { equipmentSlots, rarityColors } from '../constants/game';
import { useTranslation } from '../i18n/i18n';
import { getItemName } from '../i18n/game-content';
import { useTheme } from '../theme/theme-provider';
import { getCharacterStats } from '../utils/character';
import { getDeviceTimeZone } from '../utils/device';

export function ArenaHomeScreen({ initialCharacter, initialBattleAllowance, onSelectEquipment, onStartFight }) {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const [profile, setProfile] = useState({ character: initialCharacter, equipment: {}, battleAllowance: initialBattleAllowance });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  async function loadProfile() {
    setError(''); setIsLoading(true);
    try {
      const [characterProfile, battleAllowance] = await Promise.all([authApi.getCharacterProfile(), authApi.getBattleAllowance(getDeviceTimeZone())]);
      setProfile({ ...characterProfile, battleAllowance });
    } catch (profileError) { setError(profileError.message || t('errors.loadFighter')); } finally { setIsLoading(false); }
  }

  useEffect(() => { loadProfile(); }, []);
  useEffect(() => {
    let resetTimer;
    const scheduleRefresh = () => {
      const now = new Date(); const nextReset = new Date(now); nextReset.setHours(12, 0, 1, 0);
      if (nextReset <= now) nextReset.setDate(nextReset.getDate() + 1);
      resetTimer = setTimeout(() => { loadProfile(); scheduleRefresh(); }, nextReset.getTime() - now.getTime());
    };
    scheduleRefresh(); return () => clearTimeout(resetTimer);
  }, []);

  if (isLoading) return <SafeAreaView style={styles.loadingScreen}><ActivityIndicator color={colors.red} size="large" /></SafeAreaView>;
  const character = profile.character;
  const levelProgress = Math.max(0, Math.min(profile.levelProgress?.percent ?? 0, 100));
  const characterStats = getCharacterStats(profile.stats || character || {}, t);
  const battleAllowance = profile.battleAllowance || { limit: 3, remaining: 0 };
  const canFight = battleAllowance.unlimited || battleAllowance.remaining > 0;
  return <SafeAreaView style={styles.homeSafeArea} edges={['top', 'bottom']}><View style={styles.homeContent}>
    <View style={styles.profileSheet}><View style={styles.profileHeader}>
      <View style={styles.profileMetric}><Text style={styles.metricLabel}>{t('common.level')}</Text><Text selectable style={styles.metricValue}>{character?.level ?? 1}</Text><View accessibilityLabel={t('home.experienceAccessibility')} style={styles.experienceTrack}><View style={[styles.experienceFill, { width: `${levelProgress}%` }]} /></View></View>
      <View style={styles.profileIdentity}><Text selectable ellipsizeMode="tail" numberOfLines={1} style={styles.profileName}>{character?.name || t('common.fighter')}</Text><Text selectable style={styles.profileClass}>{t(`class.${character?.fighter_class || 'warrior'}`)}</Text></View>
      <View style={styles.profileMetric}><Text style={styles.metricLabel}>{t('common.gold')}</Text><Text selectable style={styles.metricValue}>{character?.gold ?? 0}</Text></View>
    </View><View style={styles.statsSection}>{characterStats.map(([label, value]) => <View key={label} style={styles.statCell}><Text style={styles.statLabel}>{label}</Text><Text selectable style={styles.statValue}>{value}</Text></View>)}</View>
    <View style={styles.equipmentGrid}>{equipmentSlots.map(([id, labelKey]) => {
      const item = profile.equipment[id];
      const label = t(labelKey);
      return <Pressable accessibilityLabel={t('home.chooseGear', { gear: label })} accessibilityRole="button" key={id} onPress={() => onSelectEquipment(id)} style={styles.equipmentCell}><Text style={styles.equipmentLabel}>{label}</Text><View style={[styles.emptyEquipmentSlot, item?.rarity && { backgroundColor: rarityColors[item.rarity] }]}><Text selectable style={[styles.emptySlotText, item?.name && styles.equippedSlotText]}>{item ? getItemName(item, t) : '—'}</Text></View></Pressable>;
    })}</View></View>
    {error ? <View style={styles.homeError}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadProfile}><Text style={styles.retryText}>{t('common.retry')}</Text></Pressable></View> : null}
    <View style={styles.fightArea}><Pressable accessibilityLabel={t('home.findOpponent')} accessibilityRole="button" accessibilityState={{ disabled: !canFight }} disabled={!canFight} onPress={onStartFight} style={({ pressed }) => [styles.fightButton, !canFight && styles.fightButtonDisabled, pressed && styles.buttonPressed]}><Text style={styles.fightButtonText}>{t('home.fight')}</Text></Pressable><Text selectable style={styles.battleCount}>{battleAllowance.unlimited ? t('home.battlesUnlimited') : t('home.battles', { count: battleAllowance.remaining, remaining: battleAllowance.remaining, limit: battleAllowance.limit })}</Text></View>
  </View></SafeAreaView>;
}
