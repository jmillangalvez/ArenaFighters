import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { rarityColors } from '../constants/game';
import { styles } from '../styles/appStyles';
import { palette } from '../theme/palette';
import { formatItemBonuses } from '../utils/character';

export function SellInventoryScreen({ onBack, onCharacterUpdated }) {
  const [inventory, setInventory] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [detailItem, setDetailItem] = useState(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSelling, setIsSelling] = useState(false);

  async function loadInventory() {
    setError(''); setIsLoading(true);
    try { setInventory(await authApi.getSellInventory()); } catch (loadError) { setError(loadError.message || 'We could not load your gear.'); } finally { setIsLoading(false); }
  }

  useEffect(() => { loadInventory(); }, []);
  const items = inventory?.items || [];
  const selectedItems = items.filter((item) => selectedIds.includes(item.id));
  const totalValue = selectedItems.reduce((total, item) => total + item.sellPrice, 0);
  const gold = inventory?.character?.gold ?? 0;

  function toggleItem(item) {
    if (!item.canSell) return;
    setSelectedIds((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id]);
  }

  async function sellItems(itemIds) {
    if (!itemIds.length || isSelling) return;
    setError(''); setIsSelling(true);
    try {
      const result = await authApi.sellInventoryItems(itemIds);
      onCharacterUpdated(result.character);
      setInventory((current) => ({ ...current, character: result.character, items: current.items.filter((item) => !result.soldItemIds.includes(item.id)) }));
      setSelectedIds([]); setShowConfirmation(false); setDetailItem(null);
    } catch (sellError) { setError(sellError.message || 'We could not sell that gear.'); setShowConfirmation(false); } finally { setIsSelling(false); }
  }

  if (detailItem) {
    return <SafeAreaView edges={['top']} style={styles.shopSafeArea}><View style={styles.shopDetailPage}>
      <View style={styles.shopDetailTop}><Pressable accessibilityRole="button" onPress={() => setDetailItem(null)} style={styles.shopBack}><Text selectable style={styles.shopBackText}>Back</Text></Pressable><Text selectable style={styles.shopGold}>Gold {gold}</Text></View>
      <ScrollView contentContainerStyle={styles.shopDetailContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.shopDetailIcon, { backgroundColor: rarityColors[detailItem.rarity] || palette.rarityCommon }]}><Text selectable style={styles.shopDetailGear}>{detailItem.gear}</Text></View>
        <Text selectable style={styles.shopDetailName}>{detailItem.name}</Text><Text selectable style={[styles.shopDetailRarity, { color: rarityColors[detailItem.rarity] || palette.rarityCommon }]}>{detailItem.rarity}</Text>
        <Text selectable style={styles.shopDetailMeta}>{detailItem.fighter_class} · {detailItem.gear}</Text>
        {!!formatItemBonuses(detailItem.attributes) && <Text selectable style={styles.shopDetailBonuses}>{formatItemBonuses(detailItem.attributes)}</Text>}
        {detailItem.mana_cost != null && <Text selectable style={styles.shopDetailBonuses}>Mana {detailItem.mana_cost} · Cooldown {detailItem.cooldown}</Text>}
        {!!detailItem.effect && <Text selectable style={styles.shopDetailEffect}>{detailItem.effect}</Text>}
        {detailItem.equipped && <Text selectable style={styles.sellEquippedNotice}>🔒 Equipped gear cannot be sold</Text>}
        {error ? <Text selectable style={styles.error}>{error}</Text> : null}
      </ScrollView>
      <View style={styles.shopBuyArea}><Text selectable style={styles.shopBuyPrice}>{detailItem.sellPrice} Gold</Text><Pressable accessibilityRole="button" accessibilityState={{ disabled: !detailItem.canSell || isSelling }} disabled={!detailItem.canSell || isSelling} onPress={() => sellItems([detailItem.id])} style={({ pressed }) => [styles.shopBuyButton, !detailItem.canSell && styles.shopBuyButtonDisabled, pressed && styles.buttonPressed]}>{isSelling ? <ActivityIndicator color={palette.white} /> : <Text selectable style={styles.shopBuyButtonText}>{detailItem.canSell ? 'Sell' : 'Online Shop only'}</Text>}</Pressable></View>
    </View></SafeAreaView>;
  }

  return <SafeAreaView edges={['top']} style={styles.shopSafeArea}><View style={styles.sellPage}>
    <View style={styles.shopDetailTop}><Pressable accessibilityRole="button" onPress={onBack} style={styles.shopBack}><Text selectable style={styles.shopBackText}>Back</Text></Pressable><Text selectable style={styles.shopGold}>Gold {gold}</Text></View>
    <Text selectable style={styles.successTitle}>Sell gear</Text><Text selectable style={styles.sellHint}>Tap to select. Hold an item for details.</Text>
    {isLoading ? <View style={styles.shopLoading}><ActivityIndicator color={palette.red} size="large" /></View> : error ? <View style={styles.shopContent}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadInventory}><Text selectable style={styles.retryText}>Retry</Text></Pressable></View> : <ScrollView style={styles.inventoryScroll} contentContainerStyle={styles.sellGrid} showsVerticalScrollIndicator={false}>{items.map((item) => {
      const selected = selectedIds.includes(item.id);
      return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled: !item.canSell }} disabled={item.equipped} key={item.id} onLongPress={() => setDetailItem(item)} onPress={() => toggleItem(item)} style={({ pressed }) => [styles.sellItem, { backgroundColor: rarityColors[item.rarity] || palette.rarityCommon }, selected && styles.sellItemSelected, !item.canSell && styles.sellItemLocked, pressed && styles.buttonPressed]}><Text selectable numberOfLines={1} style={styles.shopItemGear}>{item.gear}</Text><Text selectable numberOfLines={3} style={styles.shopItemName}>{item.name}</Text><Text selectable style={styles.shopItemPrice}>{item.equipped ? '🔒' : item.canSell ? `${item.sellPrice} G` : 'ONLINE'}</Text></Pressable>;
    })}</ScrollView>}
    <View style={styles.sellBottom}><Text selectable style={styles.sellTotal}>{selectedIds.length ? `${selectedIds.length} selected · ${totalValue} Gold` : 'Select gear to sell'}</Text><Pressable accessibilityRole="button" accessibilityState={{ disabled: !selectedIds.length }} disabled={!selectedIds.length} onPress={() => setShowConfirmation(true)} style={({ pressed }) => [styles.shopBuyButton, !selectedIds.length && styles.shopBuyButtonDisabled, pressed && styles.buttonPressed]}><Text selectable style={styles.shopBuyButtonText}>Sell</Text></Pressable></View>
    <Modal animationType="fade" transparent visible={showConfirmation} onRequestClose={() => setShowConfirmation(false)}><View style={styles.sellModalBackdrop}><View style={styles.sellModal}><Text selectable style={styles.sellModalTitle}>Sell selected gear?</Text><Text selectable style={styles.sellModalText}>You will receive {totalValue} Gold for {selectedIds.length} item{selectedIds.length === 1 ? '' : 's'}.</Text><View style={styles.sellModalActions}><Pressable accessibilityRole="button" onPress={() => setShowConfirmation(false)} style={styles.sellModalCancel}><Text selectable style={styles.sellModalCancelText}>Cancel</Text></Pressable><Pressable accessibilityRole="button" onPress={() => sellItems(selectedIds)} style={styles.sellModalConfirm}><Text selectable style={styles.shopBuyButtonText}>Sell</Text></Pressable></View></View></View></Modal>
  </View></SafeAreaView>;
}
