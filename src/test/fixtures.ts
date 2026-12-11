/** Shared test data. Mirrors ../Dental-Server/seed.js where it matters. */
import type { ValidationMessages } from '@/lib/validation/messages';
import type { Clinic, Service } from '@/types/api';

/** Plain-text messages, so assertions read like the rule they check. */
export const messages: ValidationMessages = {
  required: 'required',
  email: 'email',
  number: 'number',
  wholeNumber: 'wholeNumber',
  min: (min) => `min ${min}`,
  max: (max) => `max ${max}`,
  time: 'time',
  endAfterStart: 'endAfterStart',
  invoicePrefix: 'invoicePrefix',
};

export const clinic: Clinic = {
  name: 'ManaDent',
  logoUrl: null,
  phone: '+355 69 000 0000',
  email: 'info@manadent.example',
  address: 'Rruga e Kavajës 1',
  city: 'Tirana',
  country: 'Albania',
  taxId: 'L00000000A',
  defaultCurrency: 'ALL',
  defaultAppointmentMinutes: 30,
  workingHours: { start: '08:00', end: '20:00' },
  dentist: {
    firstName: 'Juri',
    lastName: 'Admin',
    displayName: 'Dr. Juri',
    licenseNo: null,
    degree: 'DDS',
    signatureUrl: null,
  },
  invoice: {
    prefix: 'PF',
    nextNumber: 3,
    validityDays: 30,
    bankDetails: 'IBAN AL00',
    footerNote: null,
  },
  updatedAt: '2026-11-11T09:00:00.000Z',
};

const stamp = { createdAt: '2026-11-11T09:00:00.000Z', updatedAt: '2026-11-11T09:00:00.000Z' };

export function service(overrides: Partial<Service> & Pick<Service, 'id' | 'name'>): Service {
  return { category: null, prices: { ALL: 1000, EUR: 10 }, active: true, ...stamp, ...overrides };
}
