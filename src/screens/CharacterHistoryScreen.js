import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountHistory } from '../components/account/account-history';
import { BackButton } from '../components/navigation/back-button';
import { useTranslation } from '../i18n/i18n';
import { useTheme } from '../theme/theme-provider';

export function CharacterHistoryScreen({ onBack }) {
  const { t } = useTranslation();
  const { styles } = useTheme();
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.characterHistorySafeArea}>
      <View style={styles.characterHistoryPage}>
        <View style={styles.characterHistoryHeader}>
          <BackButton onPress={onBack} />
          <Text style={styles.characterHistoryTitle}>{t('account.characterHistory')}</Text>
          <View style={styles.characterHistoryHeaderSpacer} />
        </View>
        <AccountHistory />
      </View>
    </SafeAreaView>
  );
}
