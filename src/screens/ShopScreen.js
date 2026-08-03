import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { rarityColors } from '../constants/game';
import { styles } from '../styles/appStyles';
import { palette } from '../theme/palette';
import { formatItemBonuses } from '../utils/character';
import { getDeviceTimeZone } from '../utils/device';

function ItemSlot({ item, onPress }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`View ${item.name}`} disabled={item.sold} onPress={onPress} style={({ pressed }) => [styles.shopItem, { backgroundColor: rarityColors[item.rarity] || palette.rarityCommon }, item.sold && styles.shopItemSold, pressed && styles.buttonPressed]}>
    <Text selectable numberOfLines={1} style={styles.shopItemGear}>{item.gear}</Text>
    <Text selectable numberOfLines={3} style={styles.shopItemName}>{item.sold ? 'Sold' : item.name}</Text>
    {!item.sold && <Text selectable style={styles.shopItemPrice}>{item.price} G</Text>}
  </Pressable>;
}

export function ShopScreen({ character, onCharacterUpdated, onOpenSell }) {
  const [activeShop, setActiveShop] = useState('regular');
  const [shop, setShop] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isBuying, setIsBuying] = useState(false);
  const level = character?.level ?? 1;
  const onlineShopUnlocked = level >= 5;
  const gold = shop?.character?.gold ?? character?.gold ?? 0;

  async function loadShop() {
    setError(''); setIsLoading(true);
    try { setShop(await authApi.getRegularShop(getDeviceTimeZone())); } catch (loadError) { setError(loadError.message || 'We could not load the shop.'); } finally { setIsLoading(false); }
  }

  useEffect(() => { loadShop(); }, []);
  useEffect(() => {
    let resetTimer;
    const scheduleRefresh = () => {
      const now = new Date(); const nextReset = new Date(now); nextReset.setHours(12, 0, 1, 0);
      if (nextReset <= now) nextReset.setDate(nextReset.getDate() + 1);
      resetTimer = setTimeout(() => { setSelectedItem(null); loadShop(); scheduleRefresh(); }, nextReset.getTime() - now.getTime());
    };
    scheduleRefresh(); return () => clearTimeout(resetTimer);
  }, []);

  async function buyItem() {
    if (!selectedItem || isBuying) return;
    setError(''); setIsBuying(true);
    try {
      const result = await authApi.buyRegularShopItem(selectedItem.offer_id, getDeviceTimeZone());
      onCharacterUpdated(result.character);
      setShop((current) => ({ ...current, character: result.character, items: current.items.map((item) => item.offer_id === result.offerId ? { ...item, sold: true } : item) }));
      setSelectedItem((current) => ({ ...current, sold: true }));
    } catch (buyError) { setError(buyError.message || 'We could not buy this item.'); } finally { setIsBuying(false); }
  }

  if (selectedItem) {
    const canAfford = gold >= selectedItem.price;
    return <SafeAreaView edges={['top']} style={styles.shopSafeArea}><View style={styles.shopDetailPage}>
      <View style={styles.shopDetailTop}><Pressable accessibilityRole="button" onPress={() => { setError(''); setSelectedItem(null); }} style={styles.shopBack}><Text selectable style={styles.shopBackText}>Back</Text></Pressable><Text selectable style={styles.shopGold}>Gold {gold}</Text></View>
      <ScrollView contentContainerStyle={styles.shopDetailContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.shopDetailIcon, { backgroundColor: rarityColors[selectedItem.rarity] || palette.rarityCommon }]}><Text selectable style={styles.shopDetailGear}>{selectedItem.gear}</Text></View>
        <Text selectable style={styles.shopDetailName}>{selectedItem.name}</Text>
        <Text selectable style={[styles.shopDetailRarity, { color: rarityColors[selectedItem.rarity] || palette.rarityCommon }]}>{selectedItem.rarity}</Text>
        <Text selectable style={styles.shopDetailMeta}>{selectedItem.fighter_class} · {selectedItem.gear}</Text>
        {!!formatItemBonuses(selectedItem.attributes) && <Text selectable style={styles.shopDetailBonuses}>{formatItemBonuses(selectedItem.attributes)}</Text>}
        {selectedItem.mana_cost != null && <Text selectable style={styles.shopDetailBonuses}>Mana {selectedItem.mana_cost} · Cooldown {selectedItem.cooldown}</Text>}
        {!!selectedItem.effect && <Text selectable style={styles.shopDetailEffect}>{selectedItem.effect}</Text>}
        {error ? <Text selectable style={styles.error}>{error}</Text> : null}
      </ScrollView>
      <View style={styles.shopBuyArea}><Text selectable style={styles.shopBuyPrice}>{selectedItem.price} Gold</Text><Pressable accessibilityRole="button" accessibilityState={{ disabled: selectedItem.sold || !canAfford || isBuying }} disabled={selectedItem.sold || !canAfford || isBuying} onPress={buyItem} style={({ pressed }) => [styles.shopBuyButton, (selectedItem.sold || !canAfford) && styles.shopBuyButtonDisabled, pressed && styles.buttonPressed]}>{isBuying ? <ActivityIndicator color={palette.white} /> : <Text selectable style={styles.shopBuyButtonText}>{selectedItem.sold ? 'Sold' : canAfford ? 'Buy' : 'Not enough gold'}</Text>}</Pressable></View>
    </View></SafeAreaView>;
  }

  return <SafeAreaView edges={['top']} style={styles.shopSafeArea}><View style={styles.shopPage}>
    <View style={styles.shopHeader}><Text selectable style={styles.successTitle}>Shop</Text><Text selectable style={styles.shopGold}>Gold {gold}</Text></View>
    <View style={styles.shopTabs}><Pressable accessibilityRole="tab" accessibilityState={{ selected: activeShop === 'regular' }} onPress={() => setActiveShop('regular')} style={[styles.shopTab, activeShop === 'regular' && styles.shopTabActive]}><Text selectable style={[styles.shopTabText, activeShop === 'regular' && styles.shopTabTextActive]}>Regular Shop</Text></Pressable><Pressable accessibilityRole="tab" accessibilityState={{ disabled: !onlineShopUnlocked, selected: activeShop === 'online' }} disabled={!onlineShopUnlocked} onPress={() => setActiveShop('online')} style={[styles.shopTab, !onlineShopUnlocked && styles.shopTabLocked, activeShop === 'online' && styles.shopTabActive]}><Text selectable style={[styles.shopTabText, !onlineShopUnlocked && styles.shopTabTextLocked, activeShop === 'online' && styles.shopTabTextActive]}>Online Shop</Text>{!onlineShopUnlocked && <Text selectable style={styles.shopLock}>LVL 5</Text>}</Pressable></View>
    {activeShop === 'online' ? <View style={styles.shopContent}><Text selectable style={styles.shopContentTitle}>Online Shop</Text><Text selectable style={styles.shopContentText}>Trade gear with other fighters.</Text></View> : isLoading ? <View style={styles.shopLoading}><ActivityIndicator color={palette.red} size="large" /></View> : error ? <View style={styles.shopContent}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadShop}><Text selectable style={styles.retryText}>Retry</Text></Pressable></View> : <><ScrollView contentContainerStyle={styles.shopGrid} showsVerticalScrollIndicator={false}>{shop.items.map((item) => <ItemSlot item={item} key={item.offer_id} onPress={() => setSelectedItem(item)} />)}</ScrollView><Pressable accessibilityRole="button" onPress={onOpenSell} style={({ pressed }) => [styles.shopSellEntry, pressed && styles.buttonPressed]}><Text selectable style={styles.shopSellEntryText}>Sell gear</Text></Pressable></>}
  </View></SafeAreaView>;
}
