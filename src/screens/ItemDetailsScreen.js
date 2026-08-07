import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { rarityColors } from '../constants/game';
import { styles } from '../styles/appStyles';
import { palette } from '../theme/palette';
import { formatItemBonuses } from '../utils/character';
import { getDeviceTimeZone } from '../utils/device';

function titleCase(value) {
  return value ? `${value.charAt(0).toUpperCase()}${value.slice(1)}` : '';
}

export function ItemDetailsScreen({ action, item, gold, gear, onBack, onCharacterUpdated }) {
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSellConfirmation, setShowSellConfirmation] = useState(false);
  const price = item.price ?? 0;
  const canAfford = gold >= price;
  const canSell = item.canSell !== false;

  async function completeAction() {
    if (isSubmitting) return;
    setError(''); setIsSubmitting(true);
    try {
      if (action === 'buy') {
        const result = await authApi.buyRegularShopItem(item.offer_id, getDeviceTimeZone());
        onCharacterUpdated(result.character);
      } else if (action === 'sell') {
        const result = await authApi.sellInventoryItems([item.id]);
        onCharacterUpdated(result.character);
      } else {
        await authApi.setEquipment(gear, item.id);
      }
      onBack();
    } catch (actionError) {
      setError(actionError.message || `Unable to ${action} this item.`);
    } finally { setIsSubmitting(false); setShowSellConfirmation(false); }
  }

  const buttonLabel = action === 'buy' ? 'Buy' : action === 'sell' ? 'Sell' : `Equip ${titleCase(gear)}`;
  const disabled = action === 'buy' ? item.sold || !canAfford : action === 'sell' ? !canSell : false;
  const status = item.sold ? 'Sold' : action === 'buy' && !canAfford ? 'Not enough gold' : action === 'sell' && !canSell ? 'Equipped gear cannot be sold' : '';

  return <SafeAreaView edges={['top', 'bottom']} style={styles.shopSafeArea}><View style={styles.shopDetailPage}>
    <View style={styles.shopDetailTop}><Pressable accessibilityRole="button" onPress={onBack} style={styles.shopBack}><Text selectable style={styles.shopBackText}>Back</Text></Pressable><Text selectable style={styles.shopGold}>Gold {gold}</Text></View>
    <ScrollView contentContainerStyle={styles.shopDetailContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.shopDetailIcon, { backgroundColor: rarityColors[item.rarity] || palette.rarityCommon }]} />
      <Text selectable style={styles.shopDetailName}>{item.name}</Text>
      <Text selectable style={styles.shopDetailMeta}>{titleCase(item.fighter_class)} · {titleCase(item.gear)}</Text>
      {!!formatItemBonuses(item.attributes) && <Text selectable style={styles.shopDetailBonuses}>{formatItemBonuses(item.attributes)}</Text>}
      {item.mana_cost != null && <Text selectable style={styles.shopDetailBonuses}>Mana {item.mana_cost} · Cooldown {item.cooldown}</Text>}
      {!!item.effect && <Text selectable style={styles.shopDetailEffect}>{item.effect}</Text>}
      {!!error && <Text selectable style={styles.error}>{error}</Text>}
    </ScrollView>
    <View style={styles.shopBuyArea}>{status ? <Text selectable style={styles.shopActionSummary}>{status}</Text> : null}<Text selectable style={styles.shopBuyPrice}>{price} Gold</Text>{action !== 'view' && <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || isSubmitting }} disabled={disabled || isSubmitting} onPress={() => action === 'sell' ? setShowSellConfirmation(true) : completeAction()} style={({ pressed }) => [styles.shopBuyButton, disabled && styles.shopBuyButtonDisabled, pressed && styles.buttonPressed]}>{isSubmitting ? <ActivityIndicator color={palette.white} /> : <Text selectable style={styles.shopBuyButtonText}>{buttonLabel}</Text>}</Pressable>}</View>
    <Modal animationType="fade" transparent visible={showSellConfirmation} onRequestClose={() => setShowSellConfirmation(false)}><View style={styles.sellModalBackdrop}><View style={styles.sellModal}><Text selectable style={styles.sellModalTitle}>Sell this item?</Text><Text selectable style={styles.sellModalText}>You will receive {price} Gold for {item.name}.</Text><View style={styles.sellModalActions}><Pressable accessibilityRole="button" onPress={() => setShowSellConfirmation(false)} style={styles.sellModalCancel}><Text selectable style={styles.sellModalCancelText}>Cancel</Text></Pressable><Pressable accessibilityRole="button" onPress={completeAction} style={styles.sellModalConfirm}><Text selectable style={styles.shopBuyButtonText}>Sell</Text></Pressable></View></View></View></Modal>
  </View></SafeAreaView>;
}
