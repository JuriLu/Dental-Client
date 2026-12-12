import { format } from 'date-fns/format';
import { isValid } from 'date-fns/isValid';
import { parse } from 'date-fns/parse';

/** The API's date-only format (`birthDate`). */
const API_DATE = 'yyyy-MM-dd';

/**
 * Reads a date a person typed in their chosen format (e.g. `11/12/1990` for `dd/MM/yyyy`).
 * Strict: `1/2/90` or `31/02/1990` are rejected rather than guessed at.
 * @returns the API date (`1990-12-11`), or `null` if the text is not a real date in that format.
 */
export function parseDateInput(text: string, pattern: string): string | null {
  const value = text.trim();
  if (!value) return null;
  const date = parse(value, pattern, new Date(2000, 0, 1));
  if (!isValid(date) || format(date, pattern) !== value) return null;
  return format(date, API_DATE);
}

/** `1990-12-11` → `11/12/1990` (for the form). Anything that is not an API date gives `""`. */
export function formatDateInput(apiDate: string | null | undefined, pattern: string): string {
  if (!apiDate) return '';
  const date = parse(apiDate, API_DATE, new Date(2000, 0, 1));
  return isValid(date) ? format(date, pattern) : '';
}
