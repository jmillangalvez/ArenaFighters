import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { BackButton } from '../components/navigation/back-button';
import { rarityColors } from '../constants/game';
import { useTranslation } from '../i18n/i18n';
import { getItemEffect, getItemName } from '../i18n/game-content';
import { useTheme } from '../theme/theme-provider';
import { formatItemBonuses } from '../utils/character';
import { getDeviceTimeZone } from '../utils/device';

export function ItemDetailsScreen({ action, item, gold, gear, onBack, onCharacterUpdated }) {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSellConfirmation, setShowSellConfirmation] = useState(false);
  const price = item.price ?? 0;
  const canAfford = gold >= price;
  const canSell = item.canSell !== false;
  const itemName = getItemName(item, t);
  const itemEffect = getItemEffect(item, t);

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
      setError(actionError.message || t('shop.actionError', { action: t(`common.${action}`).toLocaleLowerCase() }));
    } finally { setIsSubmitting(false); setShowSellConfirmation(false); }
  }

  const buttonLabel = action === 'buy' ? t('common.buy') : action === 'sell' ? t('common.sell') : t('shop.equip', { gear: t(`gear.${gear}`) });
  const disabled = action === 'buy' ? item.sold || !canAfford : action === 'sell' ? !canSell : false;
  const status = item.sold ? t('shop.sold') : action === 'buy' && !canAfford ? t('shop.notEnoughGold') : action === 'sell' && !canSell ? t('shop.equippedCannotSell') : '';

  return <SafeAreaView edges={['top', 'bottom']} style={styles.shopSafeArea}><View style={styles.shopDetailPage}>
    <View style={styles.shopDetailTop}><BackButton onPress={onBack} /><Text selectable style={styles.shopGold}>{t('common.gold')} {gold}</Text></View>
    <ScrollView contentContainerStyle={styles.shopDetailContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.shopDetailIcon, { backgroundColor: rarityColors[item.rarity] || colors.rarityCommon }]} />
      <Text selectable style={styles.shopDetailName}>{itemName}</Text>
      <Text selectable style={styles.shopDetailMeta}>{t(`class.${item.fighter_class}`)} · {t(`gear.${item.gear}`)}</Text>
      {!!formatItemBonuses(item.attributes, t) && <Text selectable style={styles.shopDetailBonuses}>{formatItemBonuses(item.attributes, t)}</Text>}
      {item.mana_cost != null && <Text selectable style={styles.shopDetailBonuses}>{t('shop.manaCooldown', { mana: item.mana_cost, cooldown: item.cooldown })}</Text>}
      {!!itemEffect && <Text selectable style={styles.shopDetailEffect}>{itemEffect}</Text>}
      {!!error && <Text selectable style={styles.error}>{error}</Text>}
    </ScrollView>
    <View style={styles.shopBuyArea}>{status ? <Text selectable style={styles.shopActionSummary}>{status}</Text> : null}<Text selectable style={styles.shopBuyPrice}>{t('shop.price', { price })}</Text>{action !== 'view' && <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || isSubmitting }} disabled={disabled || isSubmitting} onPress={() => action === 'sell' ? setShowSellConfirmation(true) : completeAction()} style={({ pressed }) => [styles.shopBuyButton, disabled && styles.shopBuyButtonDisabled, pressed && styles.buttonPressed]}>{isSubmitting ? <ActivityIndicator color={colors.white} /> : <Text selectable style={styles.shopBuyButtonText}>{buttonLabel}</Text>}</Pressable>}</View>
    <Modal animationType="fade" transparent visible={showSellConfirmation} onRequestClose={() => setShowSellConfirmation(false)}><View style={styles.sellModalBackdrop}><View style={styles.sellModal}><Text selectable style={styles.sellModalTitle}>{t('shop.sellConfirmationTitle')}</Text><Text selectable style={styles.sellModalText}>{t('shop.sellConfirmationText', { price, name: itemName })}</Text><View style={styles.sellModalActions}><Pressable accessibilityRole="button" onPress={() => setShowSellConfirmation(false)} style={styles.sellModalCancel}><Text selectable style={styles.sellModalCancelText}>{t('common.cancel')}</Text></Pressable><Pressable accessibilityRole="button" onPress={completeAction} style={styles.sellModalConfirm}><Text selectable style={styles.shopBuyButtonText}>{t('common.sell')}</Text></Pressable></View></View></View></Modal>
  </View></SafeAreaView>;
}
