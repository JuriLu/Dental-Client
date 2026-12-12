import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import type { Language } from '@/types/api';

import { en } from './locales/en';
import { it } from './locales/it';
import { sq } from './locales/sq';

export const LANGUAGES = ['en', 'it', 'sq'] as const satisfies readonly Language[];

export const resources = {
  en: { translation: en },
  it: { translation: it },
  sq: { translation: sq },
} as const;

const LAST_LANGUAGE_KEY = 'manadent.language';

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

/** Device language if we support it, otherwise English. */
export function deviceLanguage(): Language {
  const code = getLocales()[0]?.languageCode;
  return isLanguage(code) ? code : 'en';
}

const i18n = createInstance();
// One app-wide instance, initialised synchronously (resources are bundled, no backend).
i18n.use(initReactI18next).init({
  resources,
  lng: deviceLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React already escapes
});

/** Changes the UI language and remembers it on this device (used before sign-in). */
export async function setLanguage(language: Language): Promise<void> {
  if (i18n.language !== language) await i18n.changeLanguage(language);
  await AsyncStorage.setItem(LAST_LANGUAGE_KEY, language).catch(() => {});
}

/** Restores the language last used on this device, if any. */
export async function restoreLanguage(): Promise<void> {
  const saved = await AsyncStorage.getItem(LAST_LANGUAGE_KEY).catch(() => null);
  if (isLanguage(saved) && saved !== i18n.language) await i18n.changeLanguage(saved);
}

export function currentLanguage(): Language {
  return isLanguage(i18n.language) ? i18n.language : 'en';
}

export default i18n;
