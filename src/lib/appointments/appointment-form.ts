import { z } from 'zod';

import { formatDateInput, parseDateInput } from '@/lib/i18n/date-input';
import { normalizePhone } from '@/lib/phone/phone';
import type { ValidationMessages } from '@/lib/validation/messages';
import {
  APPOINTMENT_STATUSES,
  type AppointmentInput,
  type AppointmentReason,
  type AppointmentStatus,
  type AppointmentWithPatient,
  type PatientInput,
  type PatientSummary,
} from '@/types/api';

import { dayKey, formatClock, minutesOfDay, parseClock } from './schedule';

export type PatientMode = 'existing' | 'new';

/** What the appointment form edits. Times are local `HH:MM`; the date is in the user's format. */
export type AppointmentFormValues = {
  patientMode: PatientMode;
  patient: PatientSummary | null;
  /** The quick form for someone who is not a patient yet. */
  newPatient: { firstName: string; lastName: string; phone: string };
  date: string;
  startTime: string;
  endTime: string;
  /** In order; at least one. */
  reasons: AppointmentReason[];
  notes: string;
  status: AppointmentStatus;
};

/** The form's result: the patient to book (existing, or one to create first) and the appointment. */
export type AppointmentFormOutput = {
  patient: { kind: 'existing'; id: string } | { kind: 'new'; input: PatientInput };
  appointment: Omit<AppointmentInput, 'patientId'>;
};

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

/** An active patient with only the details the quick form asks for. */
export function quickPatientInput(firstName: string, lastName: string, phone: string): PatientInput {
  return {
    firstName,
    lastName,
    phone,
    gender: null,
    birthDate: null,
    email: null,
    address: null,
    city: null,
    idNumber: null,
    profession: null,
    source: null,
    photoUrl: null,
    allergies: { has: false, details: null },
    medicalNotes: null,
    notes: null,
    emergencyContact: null,
    status: 'active',
  };
}

/** A local date (`yyyy-MM-dd`) and clock time (`HH:MM`) as a UTC ISO date-time. */
export function toIso(apiDate: string, clock: string): string {
  const [year = 0, month = 1, day = 1] = apiDate.split('-').map(Number);
  const minutes = parseClock(clock);
  return new Date(year, month - 1, day, Math.floor(minutes / 60), minutes % 60).toISOString();
}

export function createAppointmentSchema(
  m: ValidationMessages,
  dateFormat: string,
): z.ZodType<AppointmentFormOutput, AppointmentFormValues> {
  const text = z.string().trim();
  return z
    .object({
      patientMode: z.enum(['existing', 'new']),
      patient: z.custom<PatientSummary | null>(),
      newPatient: z.object({ firstName: text, lastName: text, phone: text }),
      date: text,
      startTime: text,
      endTime: text,
      reasons: z.array(z.object({ serviceId: z.string().nullable(), label: text })),
      notes: text,
      status: z.enum(APPOINTMENT_STATUSES),
    })
    .superRefine((v, ctx) => {
      const issue = (path: (string | number)[], message: string): void => {
        ctx.addIssue({ code: 'custom', path, message });
      };
      if (v.patientMode === 'existing' && !v.patient) issue(['patient'], m.required);
      if (v.patientMode === 'new') {
        if (!v.newPatient.firstName) issue(['newPatient', 'firstName'], m.required);
        if (!v.newPatient.lastName) issue(['newPatient', 'lastName'], m.required);
        if (!v.newPatient.phone) issue(['newPatient', 'phone'], m.required);
        else if (!normalizePhone(v.newPatient.phone)) issue(['newPatient', 'phone'], m.phone);
      }
      if (!v.date) issue(['date'], m.required);
      else if (!parseDateInput(v.date, dateFormat)) issue(['date'], m.date(dateFormat.toUpperCase()));
      const startOk = CLOCK.test(v.startTime);
      const endOk = CLOCK.test(v.endTime);
      if (!startOk) issue(['startTime'], v.startTime ? m.time : m.required);
      if (!endOk) issue(['endTime'], v.endTime ? m.time : m.required);
      if (startOk && endOk && v.endTime <= v.startTime) issue(['endTime'], m.appointmentEnd);
      if (v.reasons.length === 0) issue(['reasons'], m.required);
    })
    .transform((v): AppointmentFormOutput => {
      // Valid here: superRefine stopped anything else.
      const date = parseDateInput(v.date, dateFormat) ?? '';
      return {
        patient:
          v.patientMode === 'existing' && v.patient
            ? { kind: 'existing', id: v.patient.id }
            : {
                kind: 'new',
                input: quickPatientInput(
                  v.newPatient.firstName,
                  v.newPatient.lastName,
                  normalizePhone(v.newPatient.phone) ?? v.newPatient.phone,
                ),
              },
        appointment: {
          start: toIso(date, v.startTime),
          end: toIso(date, v.endTime),
          status: v.status,
          reasons: v.reasons,
          notes: v.notes || null,
        },
      };
    }) as unknown as z.ZodType<AppointmentFormOutput, AppointmentFormValues>; // zod infers `patient` too loosely through z.custom
}

type Defaults = {
  dateFormat: string;
  /** For a new appointment: the day and time to start from (`yyyy-MM-dd`, `HH:MM`). */
  date: string;
  time: string;
  durationMinutes: number;
  patient?: PatientSummary | null;
};

/** Form values for editing `appointment`, or a new one at the given day and time. */
export function appointmentToFormValues(appointment: AppointmentWithPatient | undefined, defaults: Defaults): AppointmentFormValues {
  const { dateFormat } = defaults;
  if (appointment) {
    return {
      patientMode: 'existing',
      patient: appointment.patient,
      newPatient: { firstName: '', lastName: '', phone: '' },
      date: formatDateInput(dayKey(appointment.start), dateFormat),
      startTime: formatClock(minutesOfDay(appointment.start)),
      endTime: formatClock(minutesOfDay(appointment.end)),
      reasons: appointment.reasons.map((r) => ({ ...r })),
      notes: appointment.notes ?? '',
      status: appointment.status,
    };
  }
  return {
    patientMode: 'existing',
    patient: defaults.patient ?? null,
    newPatient: { firstName: '', lastName: '', phone: '' },
    date: formatDateInput(defaults.date, dateFormat),
    startTime: defaults.time,
    endTime: formatClock(parseClock(defaults.time) + defaults.durationMinutes),
    reasons: [],
    notes: '',
    status: 'scheduled',
  };
}
