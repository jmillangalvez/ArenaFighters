import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '../api/auth';
import { BackButton } from '../components/navigation/back-button';
import { ErrorState, FighterAvatar, LoadingState } from '../components/social/social-ui';
import { equipmentSlots, rarityColors } from '../constants/game';
import { useTheme } from '../theme/theme-provider';
import { getCharacterStats } from '../utils/character';
import { useTranslation } from '../i18n/i18n';
import { getItemName } from '../i18n/game-content';

export function UserSummaryScreen({ canRemove = false, clanId, mode, onActionCompleted, onBack, user }) {
  const { t } = useTranslation();
  const { clanStyles: clan, colors, socialStyles: social, styles } = useTheme();
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState('');

  async function loadProfile() {
    setIsLoading(true);
    setError('');
    try { setProfile(await authApi.getUserSummary(user.user_id)); }
    catch (loadError) { setError(loadError.message || t('errors.loadProfile')); }
    finally { setIsLoading(false); }
  }

  useEffect(() => { loadProfile(); }, [user.user_id]);

  const actionLabel = mode === 'friend' ? t('social.removeFriend') : canRemove ? t('social.removeClanMember') : null;
  async function remove() {
    setIsRemoving(true);
    setError('');
    try {
      if (mode === 'friend') await authApi.removeFriend(user.user_id);
      else await authApi.removeClanMember(clanId, user.user_id);
      onActionCompleted();
    } catch (removeError) {
      setError(removeError.message || t('errors.actionFailed'));
      setIsRemoving(false);
    }
  }

  function confirmRemoval() {
    const title = t(mode === 'friend' ? 'social.removeFriendTitle' : 'social.removeClanMemberTitle', { name: user.name });
    const message = mode === 'friend'
      ? t('social.removeFriendText')
      : t('social.removeClanMemberText');
    Alert.alert(title, message, [{ text: t('common.cancel'), style: 'cancel' }, { text: t('common.remove'), style: 'destructive', onPress: remove }]);
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={social.detailSafeArea}>
      <View style={social.friendSettingsPage}>
        <View style={social.detailHeader}><BackButton onPress={onBack} style={social.backButton} /><Text style={social.detailTitle}>{t('common.fighter')}</Text><View style={social.headerSpacer} /></View>
        {isLoading ? <LoadingState /> : error && !profile ? <ErrorState message={error} onRetry={loadProfile} /> : <ScrollView contentContainerStyle={clan.profileContent} showsVerticalScrollIndicator={false} style={clan.profileScroll}><FighterAvatar large /><View><Text numberOfLines={1} style={clan.profileName}>{profile.character.name}</Text><Text style={[social.friendClass, { textAlign: 'center' }]}>{t(`class.${profile.character.fighter_class}`)}</Text></View><View style={clan.profileStats}>{getCharacterStats(profile.stats, t).map(([label, value]) => <View key={label} style={clan.profileStat}><Text style={clan.profileStatLabel}>{label}</Text><Text style={clan.profileStatValue}>{value}</Text></View>)}</View><View style={clan.equipmentGrid}>{equipmentSlots.map(([gear, labelKey]) => { const item = profile.equipment?.[gear]; return <View key={gear} style={clan.equipmentCell}><Text style={clan.equipmentLabel}>{t(labelKey)}</Text><View style={[clan.equipmentSlot, { backgroundColor: item ? rarityColors[item.rarity] || colors.solid : colors.solid }]}><Text numberOfLines={3} style={clan.equipmentName}>{item ? getItemName(item, t) : '—'}</Text></View></View>; })}</View></ScrollView>}
        {error && profile ? <Text style={styles.error}>{error}</Text> : null}
        {actionLabel && profile ? <View style={clan.profileFooter}><Pressable accessibilityRole="button" disabled={isRemoving} onPress={confirmRemoval} style={[social.removeFriendButton, isRemoving && social.removeFriendButtonDisabled]}>{isRemoving ? <ActivityIndicator color={colors.white} /> : <Text style={social.removeFriendText}>{actionLabel}</Text>}</Pressable></View> : null}
      </View>
    </SafeAreaView>
  );
}
