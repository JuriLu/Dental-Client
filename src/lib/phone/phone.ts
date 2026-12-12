import { AsYouType, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';

/** The country assumed for a number typed without `+` (the clinic is in Albania). */
export const DEFAULT_PHONE_COUNTRY: CountryCode = 'AL';

/** The valid number in international spacing (`+355 68 535 4596`), or `null` if it is not a real number. */
export function normalizePhone(text: string): string | null {
  const phone = parsePhoneNumberFromString(text.trim(), DEFAULT_PHONE_COUNTRY);
  return phone?.isValid() ? phone.formatInternational() : null;
}

/** The country a (possibly half typed) number belongs to, once the digits say so. */
export function phoneCountry(text: string): CountryCode | null {
  if (!text.trim()) return null;
  const typing = new AsYouType(DEFAULT_PHONE_COUNTRY);
  typing.input(text);
  return typing.getCountry() ?? null;
}

/**
 * Groups the digits while the user types. Only reformats when text was added, so that
 * deleting a space is not immediately undone.
 */
export function formatPhoneInput(next: string, previous: string): string {
  if (next.length <= previous.length) return next;
  const cleaned = next.replace(/(?!^\+)[^\d]/g, '');
  return new AsYouType(DEFAULT_PHONE_COUNTRY).input(cleaned);
}
