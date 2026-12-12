import { useTranslation } from 'react-i18next';

import { useAuth } from '@/lib/auth/auth-context';
import type { Currency, Language } from '@/types/api';

import { isLanguage } from '.';
import { DEFAULT_DATE_FORMAT, isDateFormat } from './date-formats';
import { formatDate, formatMoney } from './format';

export type Formatters = {
  language: Language;
  /** The date-fns pattern chosen in Preferences, e.g. `dd/MM/yyyy`. */
  dateFormat: string;
  /** Any date-fns pattern, in the UI language (month and day names are translated). */
  date: (value: Date | string, pattern: string) => string;
  /** Numeric date in the format the user chose in Preferences, e.g. 11/12/2026. */
  shortDate: (value: Date | string) => string;
  time: (value: Date | string) => string;
  /** The first day of the week chosen in Preferences (0 = Sunday, 1 = Monday). */
  weekStartsOn: 0 | 1;
  money: (amount: number, currency: Currency) => string;
};

/** Formatters bound to the current UI language and the user's preferences; re-render when they change. */
export function useFormatters(): Formatters {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const language = isLanguage(i18n.language) ? i18n.language : 'en';
  const saved = user?.preferences.dateFormat;
  const dateFormat = isDateFormat(saved) ? saved : DEFAULT_DATE_FORMAT;
  return {
    language,
    dateFormat,
    weekStartsOn: user?.preferences.weekStartsOn ?? 1,
    date: (value, pattern) => formatDate(value, pattern, language),
    shortDate: (value) => formatDate(value, dateFormat, language),
    time: (value) => formatDate(value, 'HH:mm', language),
    money: (amount, currency) => formatMoney(amount, currency, language),
  };
}
