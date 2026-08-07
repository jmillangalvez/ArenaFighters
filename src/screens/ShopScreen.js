import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { ItemPreview } from '../components/items/item-preview';
import { useTranslation } from '../i18n/i18n';
import { useTheme } from '../theme/theme-provider';
import { getDeviceTimeZone } from '../utils/device';

function TradeItem({ item, mode, onPress }) {
  const { t } = useTranslation();
  const sold = mode === 'buy' && item.sold;
  const locked = mode === 'sell' && item.equipped;
  const unavailable = sold || locked;
  const price = item.price ?? 0;
  const trailingText = sold ? t('shop.sold') : mode === 'sell' && !item.canSell && !locked ? t('common.online') : `${price} G`;
  return <ItemPreview disabled={unavailable} item={item} locked={locked} masked={locked} onPress={onPress} trailingText={trailingText} />;
}

function ShopTabs({ shopType, tradeMode, onlineShopUnlocked, onShopTypeChange, onTradeModeChange }) {
  const { t } = useTranslation();
  const { styles } = useTheme();
  return <View style={styles.shopTabModule}><View style={styles.shopTabs}><Pressable accessibilityRole="tab" accessibilityState={{ selected: shopType === 'regular' }} onPress={() => onShopTypeChange('regular')} style={[styles.shopTab, shopType === 'regular' && styles.shopTabActive]}><Text selectable style={[styles.shopTabText, shopType === 'regular' && styles.shopTabTextActive]}>{t('shop.regular')}</Text></Pressable><Pressable accessibilityRole="tab" accessibilityState={{ selected: shopType === 'online', disabled: !onlineShopUnlocked }} disabled={!onlineShopUnlocked} onPress={() => onShopTypeChange('online')} style={[styles.shopTab, shopType === 'online' && styles.shopTabActive, !onlineShopUnlocked && styles.shopTabLocked]}><Text selectable style={[styles.shopTabText, shopType === 'online' && styles.shopTabTextActive, !onlineShopUnlocked && styles.shopTabTextLocked]}>{t('shop.online')}</Text>{!onlineShopUnlocked && <Text selectable style={styles.shopLock}>{t('shop.levelFive')}</Text>}</Pressable></View><View style={styles.shopTabSeparator} /><View style={styles.shopTradeTabs}><Pressable accessibilityRole="tab" accessibilityState={{ selected: tradeMode === 'buy' }} onPress={() => onTradeModeChange('buy')} style={[styles.shopTradeTab, tradeMode === 'buy' && styles.shopTradeTabActive]}><Text selectable style={[styles.shopTradeTabText, tradeMode === 'buy' && styles.shopTradeTabTextActive]}>{t('shop.buy')}</Text></Pressable><Pressable accessibilityRole="tab" accessibilityState={{ selected: tradeMode === 'sell' }} onPress={() => onTradeModeChange('sell')} style={[styles.shopTradeTab, tradeMode === 'sell' && styles.shopTradeTabActive]}><Text selectable style={[styles.shopTradeTabText, tradeMode === 'sell' && styles.shopTradeTabTextActive]}>{t('shop.sell')}</Text></Pressable></View></View>;
}

export function ShopScreen({ character, tradeMode, onTradeModeChange, onViewItem }) {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const [shopType, setShopType] = useState('regular');
  const [shop, setShop] = useState(null);
  const [inventory, setInventory] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const onlineShopUnlocked = (character?.level ?? 1) >= 5;
  const gold = (tradeMode === 'sell' ? inventory?.character?.gold : shop?.character?.gold) ?? character?.gold ?? 0;

  async function loadBuy() { setError(''); setIsLoading(true); try { setShop(await authApi.getRegularShop(getDeviceTimeZone())); } catch (loadError) { setError(loadError.message || t('errors.loadShop')); } finally { setIsLoading(false); } }
  async function loadSell() { setError(''); setIsLoading(true); try { setInventory(await authApi.getSellInventory()); } catch (loadError) { setError(loadError.message || t('errors.loadGear')); } finally { setIsLoading(false); } }
  useEffect(() => { if (shopType !== 'regular') return; if (tradeMode === 'buy') loadBuy(); else loadSell(); }, [shopType, tradeMode]);

  function switchMode(mode) { onTradeModeChange(mode); setError(''); }
  const currentItems = tradeMode === 'buy' ? shop?.items || [] : inventory?.items || [];
  if (shopType === 'online') return <SafeAreaView edges={['top']} style={styles.shopSafeArea}><View style={styles.shopPage}><View style={styles.shopHeader}><Text selectable style={styles.successTitle}>{t('common.shop')}</Text><Text selectable style={styles.shopGold}>{t('common.gold')} {gold}</Text></View><ShopTabs shopType={shopType} tradeMode={tradeMode} onlineShopUnlocked={onlineShopUnlocked} onShopTypeChange={setShopType} onTradeModeChange={switchMode} /><View style={styles.shopContent}><Text selectable style={styles.shopContentTitle}>{t('shop.online')}</Text><Text selectable style={styles.shopContentText}>{t('shop.onlineDescription')}</Text></View></View></SafeAreaView>;

  return <SafeAreaView edges={['top']} style={styles.shopSafeArea}><View style={styles.shopPage}><View style={styles.shopHeader}><Text selectable style={styles.successTitle}>{t('common.shop')}</Text><Text selectable style={styles.shopGold}>{t('common.gold')} {gold}</Text></View><ShopTabs shopType={shopType} tradeMode={tradeMode} onlineShopUnlocked={onlineShopUnlocked} onShopTypeChange={setShopType} onTradeModeChange={switchMode} />
    {isLoading ? <View style={styles.shopLoading}><ActivityIndicator color={colors.red} size="large" /></View> : error ? <View style={styles.shopContent}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={tradeMode === 'buy' ? loadBuy : loadSell}><Text selectable style={styles.retryText}>{t('common.retry')}</Text></Pressable></View> : <ScrollView style={styles.inventoryScroll} contentContainerStyle={styles.shopList} showsVerticalScrollIndicator={false}>{currentItems.map((item) => <TradeItem item={item} key={tradeMode === 'buy' ? item.offer_id : item.id} mode={tradeMode} onPress={() => onViewItem({ action: tradeMode, item, gold })} />)}</ScrollView>}
  </View></SafeAreaView>;
}
