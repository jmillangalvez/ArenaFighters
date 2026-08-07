import { Pressable, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from '../../i18n/i18n';
import { useTheme } from '../../theme/theme-provider';

const tabs = [
  { id: 'social', labelKey: 'navigation.social', icon: 'person.2', activeIcon: 'person.2.fill', fallback: 'S' },
  { id: 'shop', labelKey: 'navigation.shop', icon: 'bag', activeIcon: 'bag.fill', fallback: '$' },
  { id: 'home', labelKey: 'navigation.home', icon: 'house', activeIcon: 'house.fill', fallback: 'H', isPrimary: true },
  { id: 'tournament', labelKey: 'navigation.tournament', icon: 'trophy', activeIcon: 'trophy.fill', fallback: 'T' },
  { id: 'account', labelKey: 'navigation.account', icon: 'person.crop.circle', activeIcon: 'person.crop.circle.fill', fallback: 'A' },
];

export function BottomNavigation({ activeTab, onSelect }) {
  const { t } = useTranslation();
  const { colors, styles } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomSpacing = Math.max(20, insets.bottom - 14);

  return (
    <View style={[styles.navigationSafeArea, { paddingBottom: bottomSpacing }]}>
      <View style={styles.navigationBar}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <Pressable
              accessibilityLabel={t(tab.labelKey)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              key={tab.id}
              onPress={() => onSelect(tab.id)}
              style={({ pressed }) => [styles.navigationItem, pressed && styles.buttonPressed]}
            >
              <SymbolView
                fallback={<Text style={[styles.navigationFallback, isActive && styles.navigationIconActive]}>{tab.fallback}</Text>}
                name={isActive ? tab.activeIcon : tab.icon}
                resizeMode="scaleAspectFit"
                size={tab.isPrimary ? 29 : 24}
                style={styles.navigationSymbol}
                tintColor={isActive ? colors.red : colors.gray}
                weight={isActive ? 'semibold' : 'medium'}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
