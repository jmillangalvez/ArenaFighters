import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppRoot } from './src/AppRoot';
import { LanguageProvider } from './src/i18n/i18n';
import { ThemeProvider, useTheme } from './src/theme/theme-provider';

function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? 'light' : 'dark'} />;
}

function ThemedAppSurface() {
  const { colors } = useTheme();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.surface).catch(() => {});
  }, [colors.surface]);

  return (
    <View style={{ backgroundColor: colors.surface, flex: 1 }}>
      <LanguageProvider>
        <AppRoot />
        <ThemedStatusBar />
      </LanguageProvider>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider style={{ flex: 1 }}>
      <ThemeProvider>
        <ThemedAppSurface />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
