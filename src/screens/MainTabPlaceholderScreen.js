import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { styles } from '../styles/appStyles';

export function MainTabPlaceholderScreen({ title }) {
  return (
    <SafeAreaView edges={['top']} style={styles.mainTabPlaceholderSafeArea}>
      <View style={styles.mainTabPlaceholderContent}>
        <Text selectable style={styles.mainTabPlaceholderTitle}>{title}</Text>
        <Text selectable style={styles.mainTabPlaceholderText}>Coming soon</Text>
      </View>
    </SafeAreaView>
  );
}
