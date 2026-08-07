import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { preferences } from '../utils/preferences';
import { en } from './locales/en';
import { es } from './locales/es';

const LANGUAGE_STORAGE_KEY = 'arena-fighters-language';
const dictionaries = { en, es };
const supportedLanguages = Object.keys(dictionaries);
let activeLanguage = 'en';

const LanguageContext = createContext(null);

function interpolate(template, params) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => String(params[key] ?? ''));
}

export function translate(key, params = {}, language = activeLanguage) {
  const selectedDictionary = dictionaries[language] || dictionaries.en;
  const pluralKey = Number.isFinite(params.count) ? `${key}.${params.count === 1 ? 'one' : 'other'}` : key;
  const template = selectedDictionary[pluralKey]
    ?? selectedDictionary[key]
    ?? dictionaries.en[pluralKey]
    ?? dictionaries.en[key]
    ?? key;
  return interpolate(template, params);
}

export function getLanguageLocale(language = activeLanguage) {
  return language === 'es' ? 'es-ES' : 'en-US';
}

export function getCurrentLanguage() {
  return activeLanguage;
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(activeLanguage);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const storedLanguage = preferences.get(LANGUAGE_STORAGE_KEY);
    if (supportedLanguages.includes(storedLanguage)) {
      activeLanguage = storedLanguage;
      setLanguageState(storedLanguage);
      setIsReady(true);
      return undefined;
    }

    // Migrate the preference from the original SecureStore implementation once.
    let mounted = true;
    SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY)
      .then((legacyLanguage) => {
        if (!mounted || !supportedLanguages.includes(legacyLanguage)) return;
        activeLanguage = legacyLanguage;
        setLanguageState(legacyLanguage);
        preferences.set(LANGUAGE_STORAGE_KEY, legacyLanguage);
      })
      .catch(() => {})
      .finally(() => { if (mounted) setIsReady(true); });
    return () => { mounted = false; };
  }, []);

  const setLanguage = useCallback((nextLanguage) => {
    if (!supportedLanguages.includes(nextLanguage)) return;
    activeLanguage = nextLanguage;
    setLanguageState(nextLanguage);
    preferences.set(LANGUAGE_STORAGE_KEY, nextLanguage);
  }, []);

  const t = useCallback((key, params = {}) => translate(key, params, language), [language]);
  const value = useMemo(() => ({ language, locale: getLanguageLocale(language), setLanguage, t }), [language, setLanguage, t]);

  if (!isReady) return null;
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useTranslation() {
  const context = use(LanguageContext);
  if (!context) throw new Error('useTranslation must be used within LanguageProvider');
  return context;
}
