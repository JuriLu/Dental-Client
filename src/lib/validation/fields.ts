import { z } from 'zod';

import { normalizePhone } from '@/lib/phone/phone';

import { isEmail } from './email';
import type { ValidationMessages } from './messages';

/**
 * Reusable field schemas. Form inputs are strings (that is what a TextInput gives), so these
 * validate the text and transform it into what the API expects: trimmed text, `null` for empty
 * optional fields, numbers for numeric fields.
 */

/**
 * Parses a typed amount. Accepts `1500`, `12.5`, `12,50` (comma is the decimal separator in
 * Italian and Albanian). Rejects thousands separators like `1.500`, which are ambiguous.
 * @returns the number, or `null` if the text is not a valid amount with at most `decimals` decimals.
 */
export function parseDecimal(raw: string, decimals: number): number | null {
  const text = raw.trim();
  const pattern = decimals > 0 ? new RegExp(`^\\d+(?:[.,]\\d{1,${decimals}})?$`) : /^\d+$/;
  if (!pattern.test(text)) return null;
  return Number(text.replace(',', '.'));
}

/** Writes a number back into a form field (`12.5` → `"12.5"`, `null` → `""`). */
export function numberToText(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

export function requiredText(m: ValidationMessages): z.ZodType<string, string> {
  return z.string().trim().min(1, m.required);
}

/** Empty or blank → `null`. */
export function optionalText(): z.ZodType<string | null, string> {
  return z
    .string()
    .trim()
    .transform((value) => value || null);
}

export function optionalEmail(m: ValidationMessages): z.ZodType<string | null, string> {
  return z
    .string()
    .trim()
    .transform((value, ctx) => {
      if (!value) return null;
      if (!isEmail(value)) {
        ctx.addIssue({ code: 'custom', message: m.email });
        return z.NEVER;
      }
      return value;
    });
}

/** A real phone number, returned in international spacing. Empty text stays empty (pair with a required check). */
export function phoneText(m: ValidationMessages): z.ZodType<string, string> {
  return z
    .string()
    .trim()
    .transform((value, ctx) => {
      if (!value) return '';
      const phone = normalizePhone(value);
      if (phone === null) {
        ctx.addIssue({ code: 'custom', message: m.phone });
        return z.NEVER;
      }
      return phone;
    });
}

type NumberRule = { min?: number; max?: number };

/** A non-negative amount with up to `decimals` decimals (0 = whole numbers only). */
export function amountText(
  m: ValidationMessages,
  decimals: number,
  { min, max }: NumberRule = {},
): z.ZodType<number, string> {
  return z.string().transform((raw, ctx) => {
    if (!raw.trim()) {
      ctx.addIssue({ code: 'custom', message: m.required });
      return z.NEVER;
    }
    const value = parseDecimal(raw, decimals);
    if (value === null) {
      ctx.addIssue({ code: 'custom', message: decimals === 0 ? m.wholeNumber : m.number });
      return z.NEVER;
    }
    if (min !== undefined && value < min) {
      ctx.addIssue({ code: 'custom', message: m.min(min) });
      return z.NEVER;
    }
    if (max !== undefined && value > max) {
      ctx.addIssue({ code: 'custom', message: m.max(max) });
      return z.NEVER;
    }
    return value;
  });
}

export function integerText(m: ValidationMessages, rule: NumberRule = {}): z.ZodType<number, string> {
  return amountText(m, 0, rule);
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** `HH:MM`, 24-hour. */
export function timeText(m: ValidationMessages): z.ZodType<string, string> {
  return z.string().trim().regex(TIME, m.time);
}
