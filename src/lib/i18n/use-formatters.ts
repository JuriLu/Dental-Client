import { useTranslation } from 'react-i18next';

import type { Currency } from '@/types/api';

import { isLanguage } from '.';
import { formatDate, formatMoney } from './format';

/** Formatters bound to the current UI language; re-render when the language changes. */
export function useFormatters() {
  const { i18n } = useTranslation();
  const language = isLanguage(i18n.language) ? i18n.language : 'en';
  return {
    language,
    date: (value: Date | string, pattern: string) => formatDate(value, pattern, language),
    time: (value: Date | string) => formatDate(value, 'HH:mm', language),
    money: (amount: number, currency: Currency) => formatMoney(amount, currency, language),
  };
}
