import { Pressable, Text, View } from 'react-native';
import { rarityColors } from '../../constants/game';
import { styles } from '../../styles/appStyles';
import { palette } from '../../theme/palette';

function titleCase(value) {
  return value ? `${value.charAt(0).toUpperCase()}${value.slice(1)}` : '';
}

export function ItemPreview({ disabled = false, item, locked = false, masked = false, onPress, trailingText }) {
  const content = <>
    <View style={[styles.shopListRaritySlot, { backgroundColor: rarityColors[item.rarity] || palette.rarityCommon }]} />
    <View style={styles.shopListInfo}>
      <Text selectable numberOfLines={1} style={styles.shopListName}>{item.name}</Text>
      <Text selectable style={styles.shopListMeta}>{titleCase(item.fighter_class)} · {titleCase(item.gear)}</Text>
    </View>
    {trailingText ? <Text selectable style={styles.shopListPrice}>{trailingText}</Text> : null}
    {masked ? <View pointerEvents="none" style={styles.itemPreviewMask} /> : null}
    {locked ? <View pointerEvents="none" style={styles.itemPreviewLockBadge}><View style={styles.itemPreviewLockShackle} /><View style={styles.itemPreviewLockBody} /></View> : null}
  </>;

  if (!onPress) return <View style={[styles.shopListItem, disabled && !masked && styles.shopListItemSold]}>{content}</View>;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.shopListItem, disabled && !masked && styles.shopListItemSold, pressed && styles.buttonPressed]}>{content}</Pressable>;
}
