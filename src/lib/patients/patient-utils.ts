import { differenceInYears } from 'date-fns/differenceInYears';
import { isValid } from 'date-fns/isValid';
import { parse } from 'date-fns/parse';

import type { Patient, PatientSummary } from '@/types/api';

type Named = Pick<Patient | PatientSummary, 'firstName' | 'lastName'>;

export function fullName(person: Named): string {
  return `${person.firstName} ${person.lastName}`.trim();
}

/** Whole years on `now`, or `null` without a (valid, non-future) birth date. */
export function ageOn(birthDate: string | null | undefined, now: Date = new Date()): number | null {
  if (!birthDate) return null;
  const born = parse(birthDate, 'yyyy-MM-dd', new Date(2000, 0, 1));
  if (!isValid(born) || born > now) return null;
  return differenceInYears(now, born);
}

/** Digits only, keeping a leading `+`: what `tel:` and `wa.me` links want. */
export function dialableNumber(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  return trimmed.startsWith('+') ? `+${digits}` : digits;
}

export function phoneUrl(phone: string): string {
  return `tel:${dialableNumber(phone)}`;
}

export function smsUrl(phone: string): string {
  return `sms:${dialableNumber(phone)}`;
}

/** WhatsApp wants the number in international form without `+`. `00355…` is treated as `+355…`. */
export function whatsappUrl(phone: string): string {
  const number = dialableNumber(phone).replace(/^\+/, '').replace(/^00/, '');
  return `https://wa.me/${number}`;
}
