/**
 * Domain types — mirror ../Dental-Server/openapi.yaml. Update both together.
 */

export type Language = 'en' | 'it' | 'sq';
export type Currency = 'ALL' | 'EUR';

export const CURRENCIES = ['ALL', 'EUR'] as const satisfies readonly Currency[];

export type Preferences = {
  language: Language;
  /** date-fns format string, e.g. "dd/MM/yyyy" */
  dateFormat: string;
  weekStartsOn: 0 | 1;
};

export type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin';
  preferences: Preferences;
};

export type LoginResponse = { token: string; user: User };

/** Body of `PATCH /me`: any subset of the profile; `preferences` is merged, not replaced. */
export type UserUpdate = Partial<Pick<User, 'firstName' | 'lastName' | 'email'>> & {
  preferences?: Partial<Preferences>;
};

type Timestamps = { createdAt: string; updatedAt: string };

export type Clinic = {
  name: string;
  logoUrl: string | null;
  phone: string;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string;
  taxId: string | null;
  defaultCurrency: Currency;
  defaultAppointmentMinutes: number;
  workingHours: { start: string; end: string };
  dentist: {
    firstName: string;
    lastName: string;
    displayName: string;
    licenseNo: string | null;
    degree: string | null;
    signatureUrl: string | null;
  };
  invoice: {
    prefix: string;
    nextNumber: number;
    validityDays: number;
    bankDetails: string | null;
    footerNote: string | null;
  };
  updatedAt: string;
};

/** Body of `PUT /clinic`: everything except the server-owned timestamp. */
export type ClinicInput = Omit<Clinic, 'updatedAt'>;

/** Body of `POST /services` and `PUT /services/{id}` (`ServiceInput` in openapi.yaml). */
export type ServiceInput = {
  /** Main name; shown when there is no translation for the reader's language. */
  name: string;
  /** Name per app language; null = use `name`. The server always returns all three. */
  translations: Record<Language, string | null>;
  category: string | null;
  prices: Record<Currency, number>;
  active: boolean;
};

export type Service = Timestamps & ServiceInput & { id: string };

export type PatientStatus = 'active' | 'inactive';

export const GENDERS = ['female', 'male', 'other'] as const;
export type Gender = (typeof GENDERS)[number];

export type Patient = Timestamps & {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  gender: Gender | null;
  birthDate: string | null;
  phone: string;
  email: string | null;
  address: string | null;
  city: string | null;
  idNumber: string | null;
  profession: string | null;
  source: string | null;
  photoUrl: string | null;
  allergies: { has: boolean; details: string | null };
  medicalNotes: string | null;
  notes: string | null;
  emergencyContact: { name: string; phone: string } | null;
  status: PatientStatus;
};

/** Body of `POST /patients` and `PUT /patients/{id}` (`PatientInput` in openapi.yaml): `code` is server-assigned. */
export type PatientInput = Omit<Patient, 'id' | 'code' | keyof Timestamps>;

export type PatientSummary = Pick<
  Patient,
  'id' | 'code' | 'firstName' | 'lastName' | 'phone' | 'photoUrl' | 'allergies'
>;

export type AppointmentStatus = 'scheduled' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';

export const APPOINTMENT_STATUSES = [
  'scheduled',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
] as const satisfies readonly AppointmentStatus[];

export type Appointment = Timestamps & {
  id: string;
  patientId: string;
  /** ISO 8601, UTC */
  start: string;
  end: string;
  status: AppointmentStatus;
  /** What the visit is for, in order; at least one. */
  reasons: AppointmentReason[];
  notes: string | null;
  patient?: Patient; // with _expand=patient
};

/** A service (shown in the reader's language) or free text; `label` is the text as entered. */
export type AppointmentReason = { serviceId: string | null; label: string };

/** Body of `POST /appointments` and `PUT /appointments/{id}` (`AppointmentInput` in openapi.yaml). */
export type AppointmentInput = Pick<Appointment, 'patientId' | 'start' | 'end' | 'status' | 'reasons' | 'notes'>;

export type AppointmentWithPatient = Omit<Appointment, 'patient'> & { patient: PatientSummary };

export type Dashboard = {
  date: string;
  appointments: { total: number } & Record<AppointmentStatus, number>;
  nextAppointment: AppointmentWithPatient | null;
  today: AppointmentWithPatient[];
  upcoming: AppointmentWithPatient[];
  patients: { total: number; active: number };
};

export type InvoiceStatus = 'draft' | 'issued' | 'accepted' | 'expired';

export const INVOICE_STATUSES = ['draft', 'issued', 'accepted', 'expired'] as const satisfies readonly InvoiceStatus[];

/** How the patient pays. `cash` prints nothing about payment; `bank` prints the clinic's bank details. */
export type PaymentMethod = 'cash' | 'bank';

/** One line as sent (`InvoiceItemInput` in openapi.yaml). */
export type InvoiceItemInput = {
  /** The price-list service the line came from; null for free text. */
  serviceId: string | null;
  description: string;
  /** FDI tooth number(s), e.g. "36". */
  tooth: string | null;
  qty: number;
  unitPrice: number;
  /** Off the price of one unit: an amount in the invoice currency (not a percentage), at most unitPrice. */
  discount: number;
};

/** A stored line: `lineTotal` = qty × (unitPrice − discount), computed by the server. */
export type InvoiceItem = InvoiceItemInput & { lineTotal: number };

export type InvoicePatientSnapshot = Pick<
  Patient,
  'code' | 'firstName' | 'lastName' | 'phone' | 'email' | 'address' | 'city' | 'idNumber'
>;

/** The clinic as it was when the invoice was made: the PDF is printed from this, never from today's clinic. */
export type InvoiceClinicSnapshot = {
  name: string;
  logoUrl: string | null;
  phone: string;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string;
  taxId: string | null;
  dentistName: string;
  dentistLicenseNo: string | null;
  dentistSignatureUrl: string | null;
  bankDetails: string | null;
  footerNote: string | null;
};

export type Invoice = Timestamps & {
  id: string;
  /** `PF-2026-0001`, server-assigned. */
  number: string;
  patientId: string;
  currency: Currency;
  /** `yyyy-MM-dd` */
  issueDate: string;
  validUntil: string;
  status: InvoiceStatus;
  notes: string | null;
  /** The language of the PDF and of the treatment names; null = the app's language (older invoices). */
  language: Language | null;
  paymentMethod: PaymentMethod;
  /** Print the "valid until" / payment deadline date. */
  showDueDate: boolean;
  /** The original's id when this is its unsigned duplicate. */
  duplicateOf?: string | null;
  /** The visit it was made from (set when created from one); absent on older pro-formas. */
  appointmentId?: string | null;
  items: InvoiceItem[];
  subtotal: number;
  discountTotal: number;
  total: number;
  patientSnapshot: InvoicePatientSnapshot;
  clinicSnapshot: InvoiceClinicSnapshot;
};

/**
 * Body of `POST /invoices` and `PUT /invoices/{id}` (`InvoiceInput` in openapi.yaml). The server assigns the
 * number, computes the totals and freezes the snapshots.
 */
export type InvoiceInput = Pick<Invoice, 'patientId' | 'currency' | 'issueDate' | 'validUntil' | 'status' | 'notes' | 'language' | 'paymentMethod' | 'showDueDate'> & {
  items: InvoiceItemInput[];
  /** Only when creating a duplicate; the server keeps it afterwards. */
  duplicateOf?: string;
  /** Only when creating from a visit; the server keeps it afterwards. */
  appointmentId?: string;
};
