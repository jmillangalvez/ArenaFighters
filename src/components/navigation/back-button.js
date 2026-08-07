import { Pressable, Text } from 'react-native';
import { useTranslation } from '../../i18n/i18n';
import { useTheme } from '../../theme/theme-provider';

export function BackButton({ onPress, style }) {
  const { t } = useTranslation();
  const { styles } = useTheme();
  return (
    <Pressable
      accessibilityLabel={t('common.back')}
      accessibilityRole="button"
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.backIconButton, style, pressed && styles.buttonPressed]}
    >
      <Text accessible={false} style={styles.backIcon}>←</Text>
    </Pressable>
  );
}
