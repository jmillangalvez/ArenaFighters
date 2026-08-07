import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { authApi } from '../../api/auth';
import { styles } from '../../styles/appStyles';
import { palette } from '../../theme/palette';

function formatDate(value) {
  if (!value) return '';
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function titleCase(value) {
  return value ? `${value.charAt(0).toUpperCase()}${value.slice(1)}` : '';
}

function HistoryTabs({ value, options, onChange }) {
  return <View style={styles.accountHistoryTabs}>{options.map(([key, label]) => <Pressable accessibilityRole="tab" accessibilityState={{ selected: value === key }} key={key} onPress={() => onChange(key)} style={[styles.accountHistoryTab, value === key && styles.accountHistoryTabActive]}><Text selectable style={[styles.accountHistoryTabText, value === key && styles.accountHistoryTabTextActive]}>{label}</Text></Pressable>)}</View>;
}

function BattleHistoryRow({ battle }) {
  const outcome = titleCase(battle.outcome);
  const opponentDetails = [battle.opponent?.fighterClass && titleCase(battle.opponent.fighterClass), battle.opponent?.level && `Level ${battle.opponent.level}`].filter(Boolean).join(' · ');
  return <View style={styles.accountHistoryRow}><View style={styles.accountHistoryRowTop}><Text selectable style={[styles.accountHistoryAction, battle.outcome === 'victory' && styles.accountHistoryActionAccent]}>{outcome}</Text><Text selectable style={styles.accountHistoryDate}>{formatDate(battle.createdAt)}</Text></View><Text selectable numberOfLines={1} style={styles.accountHistoryName}>vs {battle.opponent?.name || 'Opponent'}</Text>{opponentDetails ? <Text selectable style={styles.accountHistoryMeta}>{opponentDetails}</Text> : null}<Text selectable style={styles.accountHistoryReward}>+{battle.experienceAwarded} XP · +{battle.goldAwarded} G</Text></View>;
}

function ShopHistoryRow({ transaction }) {
  const isSale = transaction.action === 'sell';
  return <View style={styles.accountHistoryRow}><View style={styles.accountHistoryRowTop}><Text selectable style={[styles.accountHistoryAction, isSale && styles.accountHistoryActionAccent]}>{isSale ? 'Sold' : 'Bought'}</Text><Text selectable style={styles.accountHistoryDate}>{formatDate(transaction.createdAt)}</Text></View><Text selectable numberOfLines={1} style={styles.accountHistoryName}>{transaction.itemName}</Text><Text selectable style={styles.accountHistoryMeta}>{titleCase(transaction.itemClass)} · {titleCase(transaction.itemGear)}</Text><Text selectable style={styles.accountHistoryReward}>{isSale ? '+' : '−'}{transaction.goldAmount} G</Text></View>;
}

export function AccountHistory() {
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
      setError(loadError.message || 'We could not load your history.');
    } finally { setIsLoading(false); }
  }

  useEffect(() => { loadHistory(); }, [section, shopType]);

  return <View style={styles.accountHistory}>
    <HistoryTabs value={section} options={[["battles", "Battles"], ["shop", "Shop"]]} onChange={setSection} />
    {section === 'shop' ? <HistoryTabs value={shopType} options={[["regular", "Regular"], ["online", "Online"]]} onChange={setShopType} /> : null}
    {isLoading ? <View style={styles.accountHistoryState}><ActivityIndicator color={palette.red} /></View> : error ? <View style={styles.accountHistoryState}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadHistory}><Text selectable style={styles.retryText}>Retry</Text></Pressable></View> : <ScrollView style={styles.accountHistoryList} contentContainerStyle={styles.accountHistoryListContent} showsVerticalScrollIndicator={false}>{entries.map((entry) => section === 'battles' ? <BattleHistoryRow battle={entry} key={entry.id} /> : <ShopHistoryRow key={entry.id} transaction={entry} />)}{!entries.length ? <Text selectable style={styles.accountHistoryEmpty}>{section === 'battles' ? 'No battles recorded yet.' : `No ${shopType} shop activity yet.`}</Text> : null}</ScrollView>}
  </View>;
}
