// Subpath imports: the `date-fns` and `date-fns/locale` barrels put every function and language in the bundle.
import { format as formatDateFns } from 'date-fns/format';
import type { Locale } from 'date-fns/locale';
import { enGB } from 'date-fns/locale/en-GB';
import { it as itLocale } from 'date-fns/locale/it';
import { sq as sqLocale } from 'date-fns/locale/sq';

import type { Currency, Language } from '@/types/api';

const dateLocales: Record<Language, Locale> = { en: enGB, it: itLocale, sq: sqLocale };

/** BCP 47 tags for Intl APIs (number formatting, collation). */
export const intlLocales = { en: 'en-GB', it: 'it-IT', sq: 'sq-AL' } as const satisfies Record<Language, string>;

export function formatDate(date: Date | string, pattern: string, language: Language): string {
  const value = typeof date === 'string' ? new Date(date) : date;
  return formatDateFns(value, pattern, { locale: dateLocales[language] });
}

/** ALL has no minor unit in practice; EUR shows cents. */
export function formatMoney(amount: number, currency: Currency, language: Language): string {
  const digits = currency === 'ALL' ? 0 : 2;
  try {
    return new Intl.NumberFormat(intlLocales[language], {
      style: 'currency',
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(amount);
  } catch {
    return `${amount.toFixed(digits)} ${currency}`; // engines without full Intl data
  }
}
