import type { ParseKeys, TOptions } from 'i18next';

import i18n from '@/lib/i18n';

/** Translate with a typed key (a typo fails the typecheck), so tests assert on what the user reads. */
export function t(key: ParseKeys, options: TOptions = {}): string {
  return i18n.t(key, options);
}
