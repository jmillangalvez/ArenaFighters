import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackButton } from '../components/navigation/back-button';
import { useTranslation } from '../i18n/i18n';
import { useTheme } from '../theme/theme-provider';

const themes = [
  { id: 'light', labelKey: 'theme.light' },
  { id: 'dark', labelKey: 'theme.dark' },
];

export function ThemeScreen({ onBack }) {
  const { t } = useTranslation();
  const { setTheme, styles, theme } = useTheme();

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.characterHistorySafeArea}>
      <View style={styles.characterHistoryPage}>
        <View style={styles.characterHistoryHeader}>
          <BackButton onPress={onBack} />
          <Text style={styles.characterHistoryTitle}>{t('theme.title')}</Text>
          <View style={styles.characterHistoryHeaderSpacer} />
        </View>
        <View accessibilityRole="radiogroup" style={styles.languageList}>
          {themes.map((option) => {
            const selected = theme === option.id;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                key={option.id}
                onPress={() => setTheme(option.id)}
                style={({ pressed }) => [styles.languageOption, selected && styles.languageOptionSelected, pressed && styles.buttonPressed]}
              >
                <Text style={[styles.languageOptionText, selected && styles.languageOptionTextSelected]}>{t(option.labelKey)}</Text>
                {selected ? <View style={styles.languageSelection}><Text style={styles.languageSelectedText}>{t('language.selected')}</Text><Text accessible={false} style={styles.languageCheck}>✓</Text></View> : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}
