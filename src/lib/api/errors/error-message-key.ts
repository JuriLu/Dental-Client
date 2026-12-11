import { NetworkError } from './network-error';

/** The i18n key for a generic "it failed" message, so every screen words it the same way. */
export type ErrorMessageKey = 'common.networkError' | 'common.errorGeneric';

export function errorMessageKey(error: unknown): ErrorMessageKey {
  return error instanceof NetworkError ? 'common.networkError' : 'common.errorGeneric';
}
