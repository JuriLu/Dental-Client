import { useTranslation } from 'react-i18next';

import { useAuth } from '@/lib/auth/auth-context';
import type { Currency } from '@/types/api';

import { isLanguage } from '.';
import { DEFAULT_DATE_FORMAT, isDateFormat } from './date-formats';
import { formatDate, formatMoney } from './format';

/** Formatters bound to the current UI language and the user's preferences; re-render when they change. */
export function useFormatters() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const language = isLanguage(i18n.language) ? i18n.language : 'en';
  const saved = user?.preferences.dateFormat;
  const dateFormat = isDateFormat(saved) ? saved : DEFAULT_DATE_FORMAT;
  return {
    language,
    date: (value: Date | string, pattern: string) => formatDate(value, pattern, language),
    /** Numeric date in the format the user chose in Preferences, e.g. 11/12/2026. */
    shortDate: (value: Date | string) => formatDate(value, dateFormat, language),
    time: (value: Date | string) => formatDate(value, 'HH:mm', language),
    money: (amount: number, currency: Currency) => formatMoney(amount, currency, language),
  };
}
