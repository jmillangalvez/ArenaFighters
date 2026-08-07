import { Text, View } from 'react-native';
import { equipmentSlots } from '../../constants/game';
import { useTranslation } from '../../i18n/i18n';
import { getItemName } from '../../i18n/game-content';
import { useTheme } from '../../theme/theme-provider';

function ResourceBar({ label, value, maximum, color }) {
  const { t } = useTranslation();
  const { styles } = useTheme();
  const safeMaximum = Math.max(maximum, 1);
  const safeValue = Math.max(0, Math.min(value, safeMaximum));

  return (
    <View style={styles.battleResourceRow}>
      <View accessibilityLabel={t('battle.resourceAccessibility', { label, value: safeValue, maximum: safeMaximum })} style={styles.battleResourceTrack}>
        <View style={[styles.battleResourceFill, { backgroundColor: color, width: `${Math.round((safeValue / safeMaximum) * 100)}%` }]} />
      </View>
      <View style={styles.battleResourceValue}>
        <Text selectable style={styles.battleResourceNumbers}>{safeValue}/{safeMaximum}</Text>
        <Text selectable style={styles.battleResourceLabel}>{label}</Text>
      </View>
    </View>
  );
}

function EquipmentRow({ equipment = {}, cooldown = 0 }) {
  const { t } = useTranslation();
  const { styles } = useTheme();
  return <View style={styles.battleEquipmentRow}>{equipmentSlots.map(([id, labelKey]) => (
    <View key={id} style={styles.battleEquipmentCell}>
      <Text style={styles.battleEquipmentLabel}>{t(labelKey)}</Text>
      <View style={styles.battleEquipmentSlot}>
        <Text selectable ellipsizeMode="tail" numberOfLines={2} style={styles.battleEquipmentName}>{equipment[id] ? getItemName(equipment[id], t) : '—'}</Text>
      </View>
      {id === 'skill' && cooldown > 0 ? <View style={styles.battleCooldownBadge}><Text selectable style={styles.battleCooldownText}>{cooldown}</Text></View> : null}
    </View>
  ))}</View>;
}

export function BattleFighter({ fighter, combatState, isOpponent = false }) {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const buffTotals = (combatState?.buffs || []).reduce(
    (totals, buff) => ({ ...totals, [buff.stat]: (totals[buff.stat] || 0) + buff.amount }),
    {},
  );
  const statValue = (stat, fallback) => (fighter.stats?.[stat] ?? fallback) + (buffTotals[stat] || 0);
  const maxHealth = fighter.stats?.health ?? 100;
  const maxMana = fighter.stats?.mana ?? 100;
  const identity = <View style={styles.battleIdentity}><View style={styles.battleIdentityName}>
    <Text selectable ellipsizeMode="tail" numberOfLines={1} style={styles.battleName}>{fighter.character?.name || t('common.fighter')}</Text>
    <Text selectable style={styles.battleClass}>{t(`class.${fighter.character?.fighter_class || 'warrior'}`)}</Text>
  </View><Text selectable style={styles.battleLevel}>{t('battle.levelShort', { level: fighter.character?.level ?? 1 })}</Text></View>;
  const resources = <View style={styles.battleResources}>
    <ResourceBar label={t('stat.health')} value={combatState?.hp ?? maxHealth} maximum={maxHealth} color={colors.redSurface} />
    <ResourceBar label={t('stat.mana')} value={combatState?.mana ?? maxMana} maximum={maxMana} color={colors.blue} />
  </View>;
  const stats = <View style={styles.battleStats}>{[['strength', 20], ['speed', 50], ['agility', 10], ['intelligence', 20]].map(([stat, fallback]) => <View key={stat} style={styles.battleStatCell}>
    <Text style={styles.battleStatLabel}>{t(`stat.${stat}`)}</Text><Text selectable style={styles.battleStatValue}>{statValue(stat, fallback)}</Text><Text selectable style={styles.battleStatBoost}>{buffTotals[stat] ? `+${buffTotals[stat]}` : ' '}</Text>
  </View>)}</View>;
  const equipment = <EquipmentRow equipment={fighter.equipment} cooldown={combatState?.cooldown ?? 0} />;

  return <View style={[styles.battleFighter, isOpponent && styles.battleOpponent]}>{isOpponent ? <>{equipment}{stats}{resources}{identity}</> : <>{identity}{resources}{stats}{equipment}</>}</View>;
}
