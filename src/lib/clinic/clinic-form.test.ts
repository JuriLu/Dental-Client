import { describe, expect, it } from 'vitest';

import { clinic, messages } from '@/test/fixtures';
import type { ClinicInput } from '@/types/api';

import { clinicToFormValues, createClinicSchema, defaultDisplayName, type ClinicFormValues } from './clinic-form';
import { formatInvoiceNumber } from './invoice-number';

const schema = createClinicSchema(messages);

function errorsOf(values: ClinicFormValues): Record<string, string> {
  const result = schema.safeParse(values);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]));
}

describe('clinic form', () => {
  it('round-trips the saved profile unchanged', () => {
    const { updatedAt: _ignored, ...expected } = clinic;
    expect(schema.parse(clinicToFormValues(clinic))).toEqual<ClinicInput>(expected);
  });

  it('turns typed numbers into numbers and blanks into null', () => {
    const values = clinicToFormValues(clinic);
    values.defaultAppointmentMinutes = '45';
    values.invoice.validityDays = '0';
    values.email = '  ';
    values.taxId = '';
    values.invoice.footerNote = ' Thank you ';
    const output = schema.parse(values);
    expect(output.defaultAppointmentMinutes).toBe(45);
    expect(output.invoice.validityDays).toBe(0);
    expect(output.email).toBeNull();
    expect(output.taxId).toBeNull();
    expect(output.invoice.footerNote).toBe('Thank you');
  });

  it('fills an empty display name from the dentist name', () => {
    const values = clinicToFormValues(clinic);
    values.dentist.displayName = ' ';
    values.dentist.firstName = 'Ana';
    values.dentist.lastName = 'Hoxha';
    expect(schema.parse(values).dentist.displayName).toBe('Dr. Ana Hoxha');
  });

  it('reports each invalid field at its API path', () => {
    const values = clinicToFormValues(clinic);
    values.name = '';
    values.email = 'nope';
    values.defaultAppointmentMinutes = '2';
    values.workingHours = { start: '18:00', end: '09:00' };
    values.invoice.prefix = 'P F';
    values.invoice.nextNumber = '0';
    expect(errorsOf(values)).toEqual({
      name: 'required',
      email: 'email',
      defaultAppointmentMinutes: 'min 5',
      'workingHours.end': 'endAfterStart',
      'invoice.prefix': 'invoicePrefix',
      'invoice.nextNumber': 'min 1',
    });
  });
});

describe('helpers', () => {
  it('defaultDisplayName skips missing parts', () => {
    expect(defaultDisplayName('Ana', 'Hoxha')).toBe('Dr. Ana Hoxha');
    expect(defaultDisplayName(' Ana ', '')).toBe('Dr. Ana');
  });

  it('formatInvoiceNumber matches the server numbering', () => {
    expect(formatInvoiceNumber('PF', 2026, 3)).toBe('PF-2026-0003');
    expect(formatInvoiceNumber('INV', 2027, 12345)).toBe('INV-2027-12345');
  });
});
