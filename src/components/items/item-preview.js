import { Pressable, Text, View } from 'react-native';
import { rarityColors } from '../../constants/game';
import { useTranslation } from '../../i18n/i18n';
import { getItemName } from '../../i18n/game-content';
import { useTheme } from '../../theme/theme-provider';

export function ItemPreview({ disabled = false, item, locked = false, masked = false, onPress, trailingText }) {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const content = <>
    <View style={[styles.shopListRaritySlot, { backgroundColor: rarityColors[item.rarity] || colors.rarityCommon }]} />
    <View style={styles.shopListInfo}>
      <Text selectable numberOfLines={1} style={styles.shopListName}>{getItemName(item, t)}</Text>
      <Text selectable style={styles.shopListMeta}>{t(`class.${item.fighter_class}`)} · {t(`gear.${item.gear}`)}</Text>
    </View>
    {trailingText ? <Text selectable style={styles.shopListPrice}>{trailingText}</Text> : null}
    {masked ? <View pointerEvents="none" style={styles.itemPreviewMask} /> : null}
    {locked ? <View pointerEvents="none" style={styles.itemPreviewLockBadge}><View style={styles.itemPreviewLockShackle} /><View style={styles.itemPreviewLockBody} /></View> : null}
  </>;

  if (!onPress) return <View style={[styles.shopListItem, disabled && !masked && styles.shopListItemSold]}>{content}</View>;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.shopListItem, disabled && !masked && styles.shopListItemSold, pressed && styles.buttonPressed]}>{content}</Pressable>;
}
