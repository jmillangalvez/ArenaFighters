import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { Appearance } from 'react-native';
import { createClanStyles } from '../styles/clanStyles';
import { createAppStyles } from '../styles/appStyles';
import { createSocialStyles } from '../styles/socialStyles';
import { preferences } from '../utils/preferences';
import { darkPalette, lightPalette } from './palette';

const THEME_STORAGE_KEY = 'arena-fighters-theme';
const supportedThemes = ['light', 'dark'];

const themeAssets = {
  light: {
    colors: lightPalette,
    styles: createAppStyles(lightPalette),
    socialStyles: createSocialStyles(lightPalette),
    clanStyles: createClanStyles(lightPalette),
  },
  dark: {
    colors: darkPalette,
    styles: createAppStyles(darkPalette),
    socialStyles: createSocialStyles(darkPalette),
    clanStyles: createClanStyles(darkPalette),
  },
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState('light');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const storedTheme = preferences.get(THEME_STORAGE_KEY, 'light');
    const nextTheme = supportedThemes.includes(storedTheme) ? storedTheme : 'light';
    setThemeState(nextTheme);
    Appearance.setColorScheme(nextTheme);
    setIsReady(true);
  }, []);

  const setTheme = useCallback((nextTheme) => {
    if (!supportedThemes.includes(nextTheme)) return;
    setThemeState(nextTheme);
    Appearance.setColorScheme(nextTheme);
    preferences.set(THEME_STORAGE_KEY, nextTheme);
  }, []);

  const value = useMemo(() => ({
    theme,
    setTheme,
    isDark: theme === 'dark',
    ...themeAssets[theme],
  }), [setTheme, theme]);

  if (!isReady) return null;
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = use(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
