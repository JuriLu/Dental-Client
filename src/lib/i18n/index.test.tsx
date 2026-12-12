import { afterEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';

import i18n, { currentLanguage, deviceLanguage, isLanguage, restoreLanguage, setLanguage } from '.';

const device = (languageCode: string | null): void => {
  jest.spyOn(Localization, 'getLocales').mockReturnValue([{ languageCode } as Localization.Locale]);
};

afterEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
  await i18n.changeLanguage('en');
});

describe('language', () => {
  it('recognises the three supported languages', () => {
    expect(['en', 'it', 'sq'].every(isLanguage)).toBe(true);
    expect(isLanguage('de')).toBe(false);
    expect(isLanguage(undefined)).toBe(false);
  });

  it('takes the device language when supported, otherwise English', () => {
    device('sq');
    expect(deviceLanguage()).toBe('sq');
    device('de');
    expect(deviceLanguage()).toBe('en');
    device(null);
    expect(deviceLanguage()).toBe('en');
  });

  it('changes the language and remembers it', async () => {
    await setLanguage('it');
    expect(currentLanguage()).toBe('it');
    await i18n.changeLanguage('en');
    await restoreLanguage();
    expect(currentLanguage()).toBe('it');
  });

  it('keeps the current language when nothing usable was saved', async () => {
    await restoreLanguage();
    expect(currentLanguage()).toBe('en');
    await AsyncStorage.setItem('manadent.language', 'de');
    await restoreLanguage();
    expect(currentLanguage()).toBe('en');
  });
});
