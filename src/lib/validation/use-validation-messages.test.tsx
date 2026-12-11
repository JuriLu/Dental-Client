import { afterEach, describe, expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import i18n from '@/lib/i18n';

import { useValidationMessages } from './use-validation-messages';

afterEach(async () => {
  await i18n.changeLanguage('en');
});

describe('useValidationMessages', () => {
  it('returns the messages in English, with the numbers filled in', async () => {
    const { result } = await renderHook(() => useValidationMessages());
    expect(result.current.required).toBe(i18n.t('common.required'));
    expect(result.current.min(5)).toContain('5');
    expect(result.current.max(480)).toContain('480');
  });

  it('follows the UI language', async () => {
    const { result } = await renderHook(() => useValidationMessages());
    const english = result.current.wholeNumber;
    await act(async () => {
      await i18n.changeLanguage('sq');
    });
    expect(result.current.wholeNumber).not.toBe(english);
    expect(result.current.wholeNumber).toBe(i18n.t('validation.wholeNumber'));
  });
});
