/** Shared test data. Mirrors ../Dental-Server/seed.js where it matters. */
import type { ValidationMessages } from '@/lib/validation/messages';
import type {
  Appointment,
  AppointmentWithPatient,
  Clinic,
  Dashboard,
  Invoice,
  Patient,
  PatientSummary,
  Service,
  User,
} from '@/types/api';

/** Plain-text messages, so assertions read like the rule they check. */
export const messages: ValidationMessages = {
  required: 'required',
  email: 'email',
  phone: 'phone',
  number: 'number',
  wholeNumber: 'wholeNumber',
  min: (min) => `min ${min}`,
  max: (max) => `max ${max}`,
  time: 'time',
  appointmentEnd: 'appointmentEnd',
  date: (format) => `date ${format}`,
  endAfterStart: 'endAfterStart',
  invoicePrefix: 'invoicePrefix',
  anyDate: (format) => `anyDate ${format}`,
  positive: 'positive',
  discountTooHigh: 'discountTooHigh',
  validUntil: 'validUntil',
  noLines: 'noLines',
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
  return { translations: { en: null, it: null, sq: null }, category: null, prices: { ALL: 1000, EUR: 10 }, active: true, ...stamp, ...overrides };
}

export const user: User = {
  id: 'u1',
  email: 'admin@manadent.example',
  firstName: 'Juri',
  lastName: 'Admin',
  role: 'admin',
  preferences: { language: 'en', dateFormat: 'dd/MM/yyyy', weekStartsOn: 1 },
};

export const patientSummary: PatientSummary = {
  id: 'p1',
  code: 'P-0001',
  firstName: 'Ana',
  lastName: 'Berisha',
  phone: '+355 69 111 1111',
  photoUrl: null,
  allergies: { has: false, details: null },
};

/** Local-time ISO string, so assertions on "09:30" hold in every time zone. */
export function localIso(hour: number, minute: number): string {
  return new Date(2026, 10, 11, hour, minute).toISOString();
}

export function appointment(overrides: Partial<AppointmentWithPatient> = {}): AppointmentWithPatient {
  return {
    id: 'a1',
    patientId: 'p1',
    start: localIso(9, 30),
    end: localIso(10, 0),
    status: 'confirmed',
    reasons: [{ serviceId: null, label: 'Check-up' }],
    notes: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    patient: patientSummary,
    ...overrides,
  };
}

/** An appointment as POST/PUT/PATCH return it: without the expanded patient. */
export function plainAppointment(overrides: Partial<AppointmentWithPatient> = {}): Appointment {
  const { patient: _patient, ...plain } = appointment(overrides);
  return plain;
}

export function dashboard(overrides: Partial<Dashboard> = {}): Dashboard {
  const next = appointment();
  return {
    date: '2026-11-11',
    appointments: { total: 4, scheduled: 1, confirmed: 2, completed: 1, cancelled: 0, no_show: 0 },
    nextAppointment: next,
    today: [next],
    upcoming: [appointment({ id: 'a2', reasons: [{ serviceId: null, label: 'Cleaning' }], status: 'scheduled' })],
    patients: { total: 120, active: 100 },
    ...overrides,
  };
}

export function patient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 'p1',
    code: 'P-0001',
    firstName: 'Ana',
    lastName: 'Berisha',
    gender: 'female',
    birthDate: '1990-12-11',
    phone: '+355 69 111 1111',
    email: 'ana@example.test',
    address: 'Rruga 1',
    city: 'Tirana',
    idNumber: null,
    profession: null,
    source: 'Referral',
    photoUrl: null,
    allergies: { has: false, details: null },
    medicalNotes: null,
    notes: null,
    emergencyContact: null,
    status: 'active',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

/** A saved pro-forma in lek, as the server returns it (seed invoice PF-2026-0001). */
export function invoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 'i1',
    number: 'PF-2026-0001',
    patientId: 'p1',
    currency: 'ALL',
    issueDate: '2026-12-08',
    validUntil: '2027-01-07',
    status: 'issued',
    notes: 'Treatment in two sessions.',
    language: null,
    paymentMethod: 'bank',
    showDueDate: true,
    items: [
      { serviceId: 's_rootc', description: 'Root canal treatment', tooth: '36', qty: 1, unitPrice: 15000, discount: 1500, lineTotal: 13500 },
      { serviceId: 's_crown', description: 'Zirconia crown', tooth: '36', qty: 1, unitPrice: 30000, discount: 0, lineTotal: 30000 },
    ],
    subtotal: 45000,
    discountTotal: 1500,
    total: 43500,
    patientSnapshot: {
      code: 'P-0001',
      firstName: 'Ana',
      lastName: 'Berisha',
      phone: '+355 69 111 1111',
      email: 'ana@example.test',
      address: null,
      city: 'Tirana',
      idNumber: null,
    },
    clinicSnapshot: {
      name: 'ManaDent',
      logoUrl: null,
      phone: '+355 69 000 0000',
      email: 'info@manadent.example',
      address: 'Rruga e Kavajës 1',
      city: 'Tirana',
      country: 'Albania',
      taxId: 'L00000000A',
      dentistName: 'Dr. Juri',
      dentistLicenseNo: null,
      dentistSignatureUrl: null,
      bankDetails: 'IBAN AL00',
      footerNote: 'This is a pro-forma invoice and is not a fiscal document.',
    },
    createdAt: '2026-12-08T09:00:00.000Z',
    updatedAt: '2026-12-08T09:00:00.000Z',
    ...overrides,
  };
}
