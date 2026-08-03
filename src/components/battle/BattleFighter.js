import { Text, View } from 'react-native';
import { equipmentSlots } from '../../constants/game';
import { palette } from '../../theme/palette';
import { styles } from '../../styles/appStyles';

function ResourceBar({ label, value, maximum, color }) {
  const safeMaximum = Math.max(maximum, 1);
  const safeValue = Math.max(0, Math.min(value, safeMaximum));

  return (
    <View style={styles.battleResourceRow}>
      <View accessibilityLabel={`${label} ${safeValue} of ${safeMaximum}`} style={styles.battleResourceTrack}>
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
  return <View style={styles.battleEquipmentRow}>{equipmentSlots.map(([id, label]) => (
    <View key={id} style={styles.battleEquipmentCell}>
      <Text style={styles.battleEquipmentLabel}>{label}</Text>
      <View style={styles.battleEquipmentSlot}>
        <Text selectable ellipsizeMode="tail" numberOfLines={2} style={styles.battleEquipmentName}>{equipment[id]?.name || '—'}</Text>
      </View>
      {id === 'skill' && cooldown > 0 ? <View style={styles.battleCooldownBadge}><Text selectable style={styles.battleCooldownText}>{cooldown}</Text></View> : null}
    </View>
  ))}</View>;
}

export function BattleFighter({ fighter, combatState, isOpponent = false }) {
  const buffTotals = (combatState?.buffs || []).reduce(
    (totals, buff) => ({ ...totals, [buff.stat]: (totals[buff.stat] || 0) + buff.amount }),
    {},
  );
  const statValue = (stat, fallback) => (fighter.stats?.[stat] ?? fallback) + (buffTotals[stat] || 0);
  const maxHealth = fighter.stats?.health ?? 100;
  const maxMana = fighter.stats?.mana ?? 100;
  const identity = <View style={styles.battleIdentity}><View style={styles.battleIdentityName}>
    <Text selectable ellipsizeMode="tail" numberOfLines={1} style={styles.battleName}>{fighter.character?.name || 'Fighter'}</Text>
    <Text selectable style={styles.battleClass}>{fighter.character?.fighter_class || 'warrior'}</Text>
  </View><Text selectable style={styles.battleLevel}>LVL {fighter.character?.level ?? 1}</Text></View>;
  const resources = <View style={styles.battleResources}>
    <ResourceBar label="HP" value={combatState?.hp ?? maxHealth} maximum={maxHealth} color={palette.red} />
    <ResourceBar label="Mana" value={combatState?.mana ?? maxMana} maximum={maxMana} color={palette.blue} />
  </View>;
  const stats = <View style={styles.battleStats}>{[['Strength', 'strength', 20], ['Speed', 'speed', 50], ['Agility', 'agility', 10], ['Intelligence', 'intelligence', 20]].map(([label, stat, fallback]) => <View key={stat} style={styles.battleStatCell}>
    <Text style={styles.battleStatLabel}>{label}</Text><Text selectable style={styles.battleStatValue}>{statValue(stat, fallback)}</Text><Text selectable style={styles.battleStatBoost}>{buffTotals[stat] ? `+${buffTotals[stat]}` : ' '}</Text>
  </View>)}</View>;
  const equipment = <EquipmentRow equipment={fighter.equipment} cooldown={combatState?.cooldown ?? 0} />;

  return <View style={[styles.battleFighter, isOpponent && styles.battleOpponent]}>{isOpponent ? <>{equipment}{stats}{resources}{identity}</> : <>{identity}{resources}{stats}{equipment}</>}</View>;
}
