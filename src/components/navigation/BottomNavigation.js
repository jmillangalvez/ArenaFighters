import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { styles } from '../../styles/appStyles';

const tabs = [
  { id: 'social', label: 'Social', icon: '◎' },
  { id: 'shop', label: 'Shop', icon: '▣' },
  { id: 'home', label: 'Home', icon: '⌂', isPrimary: true },
  { id: 'tournament', label: 'Tournament', icon: '★' },
  { id: 'account', label: 'Account', icon: '○' },
];

export function BottomNavigation({ activeTab, onSelect }) {
  return (
    <SafeAreaView edges={['bottom']} style={styles.navigationSafeArea}>
      <View style={styles.navigationBar}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <Pressable
              accessibilityLabel={tab.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              key={tab.id}
              onPress={() => onSelect(tab.id)}
              style={({ pressed }) => [styles.navigationItem, isActive && styles.navigationItemActive, pressed && styles.buttonPressed]}
            >
              <Text style={[styles.navigationIcon, tab.isPrimary && styles.navigationPrimaryIcon, isActive && styles.navigationIconActive]}>{tab.icon}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}
