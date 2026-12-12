import { z } from 'zod';

import {
  integerText,
  numberToText,
  optionalEmail,
  optionalText,
  phoneText,
  requiredText,
  timeText,
} from '@/lib/validation/fields';
import type { ValidationMessages } from '@/lib/validation/messages';
import { CURRENCIES, type Clinic, type ClinicInput, type Currency } from '@/types/api';

/** What the clinic form edits: the API shape, with every number as the text the user typed. */
export type ClinicFormValues = {
  name: string;
  logoUrl: string | null;
  phone: string;
  email: string;
  address: string;
  city: string;
  country: string;
  taxId: string;
  defaultCurrency: Currency;
  defaultAppointmentMinutes: string;
  workingHours: { start: string; end: string };
  dentist: {
    firstName: string;
    lastName: string;
    displayName: string;
    licenseNo: string;
    degree: string;
    signatureUrl: string | null;
  };
  invoice: {
    prefix: string;
    nextNumber: string;
    validityDays: string;
    bankDetails: string;
    footerNote: string;
  };
};

export const APPOINTMENT_MINUTES = { min: 5, max: 480 } as const;
export const VALIDITY_DAYS = { min: 0, max: 365 } as const;
const INVOICE_PREFIX = /^[A-Za-z0-9-]{1,10}$/;

/** "Dr. Ana Hoxha" when the display name is left blank. */
export function defaultDisplayName(firstName: string, lastName: string): string {
  return ['Dr.', firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
}

/**
 * Validates the clinic form and converts it to the `PUT /clinic` body.
 * Typed as ZodType<ClinicInput, ClinicFormValues>, so the compiler checks it against both shapes.
 */
export function createClinicSchema(m: ValidationMessages): z.ZodType<ClinicInput, ClinicFormValues> {
  return z.object({
    name: requiredText(m),
    logoUrl: z.string().nullable(),
    phone: requiredText(m).pipe(phoneText(m)),
    email: optionalEmail(m),
    address: optionalText(),
    city: optionalText(),
    country: requiredText(m),
    taxId: optionalText(),
    defaultCurrency: z.enum(CURRENCIES),
    defaultAppointmentMinutes: integerText(m, APPOINTMENT_MINUTES),
    workingHours: z
      .object({ start: timeText(m), end: timeText(m) })
      // "HH:MM" strings compare correctly as text.
      .refine(({ start, end }) => end > start, { message: m.endAfterStart, path: ['end'] }),
    dentist: z
      .object({
        firstName: requiredText(m),
        lastName: requiredText(m),
        displayName: z.string().trim(),
        licenseNo: optionalText(),
        degree: optionalText(),
        signatureUrl: z.string().nullable(),
      })
      .transform((dentist) => ({
        ...dentist,
        displayName: dentist.displayName || defaultDisplayName(dentist.firstName, dentist.lastName),
      })),
    invoice: z.object({
      prefix: z.string().trim().regex(INVOICE_PREFIX, m.invoicePrefix),
      nextNumber: integerText(m, { min: 1 }),
      validityDays: integerText(m, VALIDITY_DAYS),
      bankDetails: optionalText(),
      footerNote: optionalText(),
    }),
  });
}

/** Fills the form from the saved profile (`null` → empty text, numbers → text). */
export function clinicToFormValues(clinic: Clinic): ClinicFormValues {
  return {
    name: clinic.name,
    logoUrl: clinic.logoUrl,
    phone: clinic.phone,
    email: clinic.email ?? '',
    address: clinic.address ?? '',
    city: clinic.city ?? '',
    country: clinic.country,
    taxId: clinic.taxId ?? '',
    defaultCurrency: clinic.defaultCurrency,
    defaultAppointmentMinutes: numberToText(clinic.defaultAppointmentMinutes),
    workingHours: { ...clinic.workingHours },
    dentist: {
      firstName: clinic.dentist.firstName,
      lastName: clinic.dentist.lastName,
      displayName: clinic.dentist.displayName,
      licenseNo: clinic.dentist.licenseNo ?? '',
      degree: clinic.dentist.degree ?? '',
      signatureUrl: clinic.dentist.signatureUrl,
    },
    invoice: {
      prefix: clinic.invoice.prefix,
      nextNumber: numberToText(clinic.invoice.nextNumber),
      validityDays: numberToText(clinic.invoice.validityDays),
      bankDetails: clinic.invoice.bankDetails ?? '',
      footerNote: clinic.invoice.footerNote ?? '',
    },
  };
}
