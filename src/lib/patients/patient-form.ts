import { z } from 'zod';

import { formatDateInput, parseDateInput } from '@/lib/i18n/date-input';
import { optionalEmail, optionalText, phoneText, requiredText } from '@/lib/validation/fields';
import type { ValidationMessages } from '@/lib/validation/messages';
import { GENDERS, type Gender, type Patient, type PatientInput, type PatientStatus } from '@/types/api';

/** What the patient form edits: the API shape, with optional values as text (`''` = not given). */
export type PatientFormValues = {
  firstName: string;
  lastName: string;
  gender: Gender | '';
  /** In the user's chosen date format, e.g. `11/12/1990`. */
  birthDate: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  idNumber: string;
  profession: string;
  source: string;
  photoUrl: string | null;
  allergies: { has: boolean; details: string };
  medicalNotes: string;
  notes: string;
  emergencyContact: { name: string; phone: string };
  status: PatientStatus;
};

/** Where patients heard about the clinic; free text is allowed too. */
export const PATIENT_SOURCES = ['Referral', 'Walk-in', 'Social media', 'Website', 'Other'] as const;

const OLDEST_BIRTH_YEAR = 1900;

/**
 * Validates the patient form and converts it to the `POST/PUT /patients` body.
 * Required: first name, last name, phone (as the server). `dateFormat` is the user's Preferences format.
 */
export function createPatientSchema(m: ValidationMessages, dateFormat: string): z.ZodType<PatientInput, PatientFormValues> {
  return z
    .object({
      firstName: requiredText(m),
      lastName: requiredText(m),
      gender: z.enum([...GENDERS, '']),
      birthDate: z.string().transform((text, ctx) => {
        if (!text.trim()) return null;
        const api = parseDateInput(text, dateFormat);
        const year = api ? Number(api.slice(0, 4)) : 0;
        if (!api || year < OLDEST_BIRTH_YEAR || api > new Date().toISOString().slice(0, 10)) {
          ctx.addIssue({ code: 'custom', message: m.date(dateFormat.toUpperCase()) });
          return z.NEVER;
        }
        return api;
      }),
      phone: requiredText(m).pipe(phoneText(m)),
      email: optionalEmail(m),
      address: optionalText(),
      city: optionalText(),
      idNumber: optionalText(),
      profession: optionalText(),
      source: optionalText(),
      photoUrl: z.string().nullable(),
      allergies: z.object({ has: z.boolean(), details: z.string().trim() }),
      medicalNotes: optionalText(),
      notes: optionalText(),
      emergencyContact: z.object({ name: z.string().trim(), phone: phoneText(m) }),
      status: z.enum(['active', 'inactive']),
    })
    .superRefine((values, ctx) => {
      // Name and phone go together: one without the other is not a usable contact.
      const { name, phone } = values.emergencyContact;
      if (name && !phone) ctx.addIssue({ code: 'custom', message: m.required, path: ['emergencyContact', 'phone'] });
      if (phone && !name) ctx.addIssue({ code: 'custom', message: m.required, path: ['emergencyContact', 'name'] });
    })
    .transform(
      (values): PatientInput => ({
        ...values,
        gender: values.gender || null,
        allergies: { has: values.allergies.has, details: values.allergies.has ? values.allergies.details || null : null },
        emergencyContact: values.emergencyContact.name
          ? { name: values.emergencyContact.name, phone: values.emergencyContact.phone }
          : null,
      }),
    ) as unknown as z.ZodType<PatientInput, PatientFormValues>; // zod infers the pre-transform shape for `birthDate`
}

/** Form values for editing `patient`, or an empty active patient when creating one. */
export function patientToFormValues(patient: Patient | undefined, dateFormat: string): PatientFormValues {
  return {
    firstName: patient?.firstName ?? '',
    lastName: patient?.lastName ?? '',
    gender: patient?.gender ?? '',
    birthDate: formatDateInput(patient?.birthDate, dateFormat),
    phone: patient?.phone ?? '',
    email: patient?.email ?? '',
    address: patient?.address ?? '',
    city: patient?.city ?? '',
    idNumber: patient?.idNumber ?? '',
    profession: patient?.profession ?? '',
    source: patient?.source ?? '',
    photoUrl: patient?.photoUrl ?? null,
    allergies: { has: patient?.allergies.has ?? false, details: patient?.allergies.details ?? '' },
    medicalNotes: patient?.medicalNotes ?? '',
    notes: patient?.notes ?? '',
    emergencyContact: { name: patient?.emergencyContact?.name ?? '', phone: patient?.emergencyContact?.phone ?? '' },
    status: patient?.status ?? 'active',
  };
}

/** Which form fields belong to each step of the phone wizard (Basic → Medical & emergency → Additional). */
export const PATIENT_STEPS = [
  ['firstName', 'lastName', 'gender', 'birthDate', 'phone', 'email', 'address', 'city', 'photoUrl'],
  ['allergies.has', 'allergies.details', 'medicalNotes', 'emergencyContact.name', 'emergencyContact.phone'],
  ['idNumber', 'profession', 'source', 'notes', 'status'],
] as const satisfies readonly (readonly string[])[];
