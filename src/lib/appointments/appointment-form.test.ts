import { describe, expect, it } from 'vitest';

import { appointment, messages, patientSummary } from '@/test/fixtures';

import {
  appointmentToFormValues,
  createAppointmentSchema,
  quickPatientInput,
  toIso,
  type AppointmentFormValues,
} from './appointment-form';

const FORMAT = 'dd/MM/yyyy';
const schema = createAppointmentSchema(messages, FORMAT);

function values(overrides: Partial<AppointmentFormValues> = {}): AppointmentFormValues {
  return {
    ...appointmentToFormValues(undefined, { dateFormat: FORMAT, date: '2026-12-16', time: '09:00', durationMinutes: 30 }),
    patient: patientSummary,
    reasons: [{ serviceId: 's1', label: 'Check-up' }, { serviceId: null, label: 'Tooth 36' }],
    ...overrides,
  };
}

function errorsOf(form: AppointmentFormValues): Record<string, string> {
  const result = schema.safeParse(form);
  return result.success ? {} : Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]));
}

describe('createAppointmentSchema', () => {
  it('books an existing patient at a local date and time', () => {
    expect(schema.parse(values({ notes: '  ' }))).toEqual({
      patient: { kind: 'existing', id: 'p1' },
      appointment: {
        start: new Date(2026, 11, 16, 9, 0).toISOString(),
        end: new Date(2026, 11, 16, 9, 30).toISOString(),
        status: 'scheduled',
        reasons: [{ serviceId: 's1', label: 'Check-up' }, { serviceId: null, label: 'Tooth 36' }],
        notes: null,
      },
    });
  });

  it('requires a patient, a date, times and at least one reason', () => {
    expect(errorsOf(values({ patient: null, date: '', startTime: '', endTime: '', reasons: [] }))).toEqual({
      patient: 'required',
      date: 'required',
      startTime: 'required',
      endTime: 'required',
      reasons: 'required',
    });
  });

  it('checks the date format, the clock format and that it ends after it starts', () => {
    expect(errorsOf(values({ date: '31/02/2026' }))).toEqual({ date: 'date DD/MM/YYYY' });
    expect(errorsOf(values({ startTime: '9:00' }))).toEqual({ startTime: 'time' });
    expect(errorsOf(values({ startTime: '10:00', endTime: '10:00' }))).toEqual({ endTime: 'appointmentEnd' });
  });

  it('books a new patient from the quick form, with the phone in international spacing', () => {
    const result = schema.parse(
      values({ patientMode: 'new', patient: null, newPatient: { firstName: ' Ana ', lastName: 'Kola', phone: '0685354596' } }),
    );
    expect(result.patient).toEqual({ kind: 'new', input: quickPatientInput('Ana', 'Kola', '+355 68 535 4596') });
  });

  it('asks for the new patient’s name and a real phone', () => {
    expect(errorsOf(values({ patientMode: 'new', newPatient: { firstName: '', lastName: '', phone: '123' } }))).toEqual({
      'newPatient.firstName': 'required',
      'newPatient.lastName': 'required',
      'newPatient.phone': 'phone',
    });
  });
});

describe('appointmentToFormValues', () => {
  it('starts a new appointment at the given time, lasting the default length', () => {
    const form = appointmentToFormValues(undefined, { dateFormat: FORMAT, date: '2026-12-16', time: '09:45', durationMinutes: 45 });
    expect(form).toMatchObject({ date: '16/12/2026', startTime: '09:45', endTime: '10:30', status: 'scheduled', patient: null });
  });

  it('fills the form from an appointment, and round-trips', () => {
    const existing = appointment({ notes: 'Bring x-ray' });
    const form = appointmentToFormValues(existing, { dateFormat: FORMAT, date: '', time: '', durationMinutes: 0 });
    expect(form).toMatchObject({ startTime: '09:30', endTime: '10:00', reasons: [{ serviceId: null, label: 'Check-up' }], notes: 'Bring x-ray', status: 'confirmed' });
    const back = schema.parse(form);
    expect(back.appointment).toMatchObject({ start: existing.start, end: existing.end, notes: 'Bring x-ray' });
  });
});

describe('quickPatientInput and toIso', () => {
  it('makes an active patient with nothing else filled in', () => {
    expect(quickPatientInput('A', 'B', '1')).toMatchObject({ firstName: 'A', status: 'active', email: null, allergies: { has: false, details: null } });
  });

  it('reads date and time as local time', () => {
    expect(toIso('2026-12-16', '08:05')).toBe(new Date(2026, 11, 16, 8, 5).toISOString());
  });
});
