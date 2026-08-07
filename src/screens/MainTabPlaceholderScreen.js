import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from '../i18n/i18n';
import { useTheme } from '../theme/theme-provider';

export function MainTabPlaceholderScreen({ title }) {
  const { t } = useTranslation();
  const { styles } = useTheme();
  return (
    <SafeAreaView edges={['top']} style={styles.mainTabPlaceholderSafeArea}>
      <View style={styles.mainTabPlaceholderContent}>
        <Text selectable style={styles.mainTabPlaceholderTitle}>{title}</Text>
        <Text selectable style={styles.mainTabPlaceholderText}>{t('navigation.comingSoon')}</Text>
      </View>
    </SafeAreaView>
  );
}
