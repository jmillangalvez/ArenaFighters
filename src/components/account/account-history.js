import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { authApi } from '../../api/auth';
import { useTranslation } from '../../i18n/i18n';
import { getItemName } from '../../i18n/game-content';
import { useTheme } from '../../theme/theme-provider';

function formatDate(value, locale) {
  if (!value) return '';
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function HistoryTabs({ value, options, onChange }) {
  const { styles } = useTheme();
  return <View style={styles.accountHistoryTabs}>{options.map(([key, label]) => <Pressable accessibilityRole="tab" accessibilityState={{ selected: value === key }} key={key} onPress={() => onChange(key)} style={[styles.accountHistoryTab, value === key && styles.accountHistoryTabActive]}><Text selectable style={[styles.accountHistoryTabText, value === key && styles.accountHistoryTabTextActive]}>{label}</Text></Pressable>)}</View>;
}

function BattleHistoryRow({ battle }) {
  const { locale, t } = useTranslation();
  const { styles } = useTheme();
  const opponentDetails = [battle.opponent?.fighterClass && t(`class.${battle.opponent.fighterClass}`), battle.opponent?.level && `${t('common.level')} ${battle.opponent.level}`].filter(Boolean).join(' · ');
  return <View style={styles.accountHistoryRow}><View style={styles.accountHistoryRowTop}><Text selectable style={[styles.accountHistoryAction, battle.outcome === 'victory' && styles.accountHistoryActionAccent]}>{t(`history.${battle.outcome}`)}</Text><Text selectable style={styles.accountHistoryDate}>{formatDate(battle.createdAt, locale)}</Text></View><Text selectable numberOfLines={1} style={styles.accountHistoryName}>{t('history.against', { name: battle.opponent?.name || t('common.opponent') })}</Text>{opponentDetails ? <Text selectable style={styles.accountHistoryMeta}>{opponentDetails}</Text> : null}<Text selectable style={styles.accountHistoryReward}>+{battle.experienceAwarded} XP · +{battle.goldAwarded} G</Text></View>;
}

function ShopHistoryRow({ transaction }) {
  const { locale, t } = useTranslation();
  const { styles } = useTheme();
  const isSale = transaction.action === 'sell';
  return <View style={styles.accountHistoryRow}><View style={styles.accountHistoryRowTop}><Text selectable style={[styles.accountHistoryAction, isSale && styles.accountHistoryActionAccent]}>{t(isSale ? 'history.sold' : 'history.bought')}</Text><Text selectable style={styles.accountHistoryDate}>{formatDate(transaction.createdAt, locale)}</Text></View><Text selectable numberOfLines={1} style={styles.accountHistoryName}>{getItemName({ id: transaction.itemId, name: transaction.itemName, fighter_class: transaction.itemClass, gear: transaction.itemGear }, t)}</Text><Text selectable style={styles.accountHistoryMeta}>{t(`class.${transaction.itemClass}`)} · {t(`gear.${transaction.itemGear}`)}</Text><Text selectable style={styles.accountHistoryReward}>{isSale ? '+' : '−'}{transaction.goldAmount} G</Text></View>;
}

export function AccountHistory() {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const [section, setSection] = useState('battles');
  const [shopType, setShopType] = useState('regular');
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  async function loadHistory() {
    setError(''); setIsLoading(true);
    try {
      const result = section === 'battles' ? await authApi.getBattleHistory() : await authApi.getShopHistory(shopType);
      setEntries(section === 'battles' ? result.battles : result.transactions);
    } catch (loadError) {
      setError(loadError.message || t('errors.loadHistory'));
    } finally { setIsLoading(false); }
  }

  useEffect(() => { loadHistory(); }, [section, shopType]);

  return <View style={styles.accountHistory}>
    <HistoryTabs value={section} options={[["battles", t('history.battles')], ["shop", t('common.shop')]]} onChange={setSection} />
    {section === 'shop' ? <HistoryTabs value={shopType} options={[["regular", t('history.regular')], ["online", t('history.online')]]} onChange={setShopType} /> : null}
    {isLoading ? <View style={styles.accountHistoryState}><ActivityIndicator color={colors.red} /></View> : error ? <View style={styles.accountHistoryState}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadHistory}><Text selectable style={styles.retryText}>{t('common.retry')}</Text></Pressable></View> : <ScrollView style={styles.accountHistoryList} contentContainerStyle={styles.accountHistoryListContent} showsVerticalScrollIndicator={false}>{entries.map((entry) => section === 'battles' ? <BattleHistoryRow battle={entry} key={entry.id} /> : <ShopHistoryRow key={entry.id} transaction={entry} />)}{!entries.length ? <Text selectable style={styles.accountHistoryEmpty}>{section === 'battles' ? t('history.noBattles') : t('history.noShop', { shopType: t(`history.${shopType}`).toLocaleLowerCase() })}</Text> : null}</ScrollView>}
  </View>;
}
