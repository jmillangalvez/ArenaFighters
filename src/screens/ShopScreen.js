import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { ItemPreview } from '../components/items/item-preview';
import { styles } from '../styles/appStyles';
import { palette } from '../theme/palette';
import { getDeviceTimeZone } from '../utils/device';

function TradeItem({ item, mode, onPress }) {
  const sold = mode === 'buy' && item.sold;
  const locked = mode === 'sell' && item.equipped;
  const unavailable = sold || locked;
  const price = item.price ?? 0;
  const trailingText = sold ? 'Sold' : mode === 'sell' && !item.canSell && !locked ? 'ONLINE' : `${price} G`;
  return <ItemPreview disabled={unavailable} item={item} locked={locked} masked={locked} onPress={onPress} trailingText={trailingText} />;
}

function ShopTabs({ shopType, tradeMode, onlineShopUnlocked, onShopTypeChange, onTradeModeChange }) {
  return <View style={styles.shopTabModule}><View style={styles.shopTabs}><Pressable accessibilityRole="tab" accessibilityState={{ selected: shopType === 'regular' }} onPress={() => onShopTypeChange('regular')} style={[styles.shopTab, shopType === 'regular' && styles.shopTabActive]}><Text selectable style={[styles.shopTabText, shopType === 'regular' && styles.shopTabTextActive]}>Regular Shop</Text></Pressable><Pressable accessibilityRole="tab" accessibilityState={{ selected: shopType === 'online', disabled: !onlineShopUnlocked }} disabled={!onlineShopUnlocked} onPress={() => onShopTypeChange('online')} style={[styles.shopTab, shopType === 'online' && styles.shopTabActive, !onlineShopUnlocked && styles.shopTabLocked]}><Text selectable style={[styles.shopTabText, shopType === 'online' && styles.shopTabTextActive, !onlineShopUnlocked && styles.shopTabTextLocked]}>Online Shop</Text>{!onlineShopUnlocked && <Text selectable style={styles.shopLock}>LVL 5</Text>}</Pressable></View><View style={styles.shopTabSeparator} /><View style={styles.shopTradeTabs}><Pressable accessibilityRole="tab" accessibilityState={{ selected: tradeMode === 'buy' }} onPress={() => onTradeModeChange('buy')} style={[styles.shopTradeTab, tradeMode === 'buy' && styles.shopTradeTabActive]}><Text selectable style={[styles.shopTradeTabText, tradeMode === 'buy' && styles.shopTradeTabTextActive]}>Buy</Text></Pressable><Pressable accessibilityRole="tab" accessibilityState={{ selected: tradeMode === 'sell' }} onPress={() => onTradeModeChange('sell')} style={[styles.shopTradeTab, tradeMode === 'sell' && styles.shopTradeTabActive]}><Text selectable style={[styles.shopTradeTabText, tradeMode === 'sell' && styles.shopTradeTabTextActive]}>Sell</Text></Pressable></View></View>;
}

export function ShopScreen({ character, tradeMode, onTradeModeChange, onViewItem }) {
  const [shopType, setShopType] = useState('regular');
  const [shop, setShop] = useState(null);
  const [inventory, setInventory] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const onlineShopUnlocked = (character?.level ?? 1) >= 5;
  const gold = (tradeMode === 'sell' ? inventory?.character?.gold : shop?.character?.gold) ?? character?.gold ?? 0;

  async function loadBuy() { setError(''); setIsLoading(true); try { setShop(await authApi.getRegularShop(getDeviceTimeZone())); } catch (loadError) { setError(loadError.message || 'We could not load the shop.'); } finally { setIsLoading(false); } }
  async function loadSell() { setError(''); setIsLoading(true); try { setInventory(await authApi.getSellInventory()); } catch (loadError) { setError(loadError.message || 'We could not load your gear.'); } finally { setIsLoading(false); } }
  useEffect(() => { if (shopType !== 'regular') return; if (tradeMode === 'buy') loadBuy(); else loadSell(); }, [shopType, tradeMode]);

  function switchMode(mode) { onTradeModeChange(mode); setError(''); }
  const currentItems = tradeMode === 'buy' ? shop?.items || [] : inventory?.items || [];
  if (shopType === 'online') return <SafeAreaView edges={['top']} style={styles.shopSafeArea}><View style={styles.shopPage}><View style={styles.shopHeader}><Text selectable style={styles.successTitle}>Shop</Text><Text selectable style={styles.shopGold}>Gold {gold}</Text></View><ShopTabs shopType={shopType} tradeMode={tradeMode} onlineShopUnlocked={onlineShopUnlocked} onShopTypeChange={setShopType} onTradeModeChange={switchMode} /><View style={styles.shopContent}><Text selectable style={styles.shopContentTitle}>Online Shop</Text><Text selectable style={styles.shopContentText}>Trade gear with other fighters.</Text></View></View></SafeAreaView>;

  return <SafeAreaView edges={['top']} style={styles.shopSafeArea}><View style={styles.shopPage}><View style={styles.shopHeader}><Text selectable style={styles.successTitle}>Shop</Text><Text selectable style={styles.shopGold}>Gold {gold}</Text></View><ShopTabs shopType={shopType} tradeMode={tradeMode} onlineShopUnlocked={onlineShopUnlocked} onShopTypeChange={setShopType} onTradeModeChange={switchMode} />
    {isLoading ? <View style={styles.shopLoading}><ActivityIndicator color={palette.red} size="large" /></View> : error ? <View style={styles.shopContent}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={tradeMode === 'buy' ? loadBuy : loadSell}><Text selectable style={styles.retryText}>Retry</Text></Pressable></View> : <ScrollView style={styles.inventoryScroll} contentContainerStyle={styles.shopList} showsVerticalScrollIndicator={false}>{currentItems.map((item) => <TradeItem item={item} key={tradeMode === 'buy' ? item.offer_id : item.id} mode={tradeMode} onPress={() => onViewItem({ action: tradeMode, item, gold })} />)}</ScrollView>}
  </View></SafeAreaView>;
}
