import { describe, expect, it } from 'vitest';

import { messages, patient } from '@/test/fixtures';

import { createPatientSchema, PATIENT_STEPS, patientToFormValues, type PatientFormValues } from './patient-form';

const FORMAT = 'dd/MM/yyyy';
const schema = createPatientSchema(messages, FORMAT);

function values(overrides: Partial<PatientFormValues> = {}): PatientFormValues {
  return { ...patientToFormValues(undefined, FORMAT), firstName: 'Ana', lastName: 'Berisha', phone: '+355 69 111 1111', ...overrides };
}

/** Error messages by field path for an invalid form. */
function errorsOf(form: PatientFormValues): Record<string, string> {
  const result = schema.safeParse(form);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]));
}

describe('createPatientSchema', () => {
  it('accepts the minimum: first name, last name, phone', () => {
    const result = schema.parse(values());
    expect(result).toMatchObject({
      firstName: 'Ana',
      lastName: 'Berisha',
      phone: '+355 69 111 1111',
      gender: null,
      birthDate: null,
      email: null,
      emergencyContact: null,
      allergies: { has: false, details: null },
      status: 'active',
    });
  });

  it('requires first name, last name and phone', () => {
    expect(errorsOf(values({ firstName: ' ', lastName: '', phone: '' }))).toEqual({
      firstName: 'required',
      lastName: 'required',
      phone: 'required',
    });
  });

  it('trims text and turns blank optional fields into null', () => {
    const result = schema.parse(values({ firstName: '  Ana ', city: '  ', address: ' Rruga 1 ' }));
    expect(result.firstName).toBe('Ana');
    expect(result.city).toBeNull();
    expect(result.address).toBe('Rruga 1');
  });

  it('validates the email only when given', () => {
    expect(errorsOf(values({ email: 'nope' }))).toEqual({ email: 'email' });
    expect(schema.parse(values({ email: 'a@b.co' })).email).toBe('a@b.co');
  });

  describe('birth date', () => {
    it('is read in the chosen format and sent as an API date', () => {
      expect(schema.parse(values({ birthDate: '11/12/1990' })).birthDate).toBe('1990-12-11');
      expect(createPatientSchema(messages, 'MM/dd/yyyy').parse(values({ birthDate: '12/11/1990' })).birthDate).toBe('1990-12-11');
    });

    it.each(['31/02/1990', '1/2/1990', 'abc', '01/01/1899'])('rejects %s, naming the expected format', (birthDate) => {
      expect(errorsOf(values({ birthDate }))).toEqual({ birthDate: 'date DD/MM/YYYY' });
    });

    it('rejects a date in the future', () => {
      const next = new Date().getFullYear() + 1;
      expect(errorsOf(values({ birthDate: `01/01/${next}` }))).toEqual({ birthDate: 'date DD/MM/YYYY' });
    });
  });

  describe('allergies', () => {
    it('keeps the details only while "has allergies" is on', () => {
      expect(schema.parse(values({ allergies: { has: true, details: ' Penicillin ' } })).allergies).toEqual({
        has: true,
        details: 'Penicillin',
      });
      expect(schema.parse(values({ allergies: { has: false, details: 'stale' } })).allergies).toEqual({
        has: false,
        details: null,
      });
      expect(schema.parse(values({ allergies: { has: true, details: '' } })).allergies).toEqual({ has: true, details: null });
    });
  });

  describe('emergency contact', () => {
    it('is null when both parts are empty and an object when both are given', () => {
      expect(schema.parse(values()).emergencyContact).toBeNull();
      expect(schema.parse(values({ emergencyContact: { name: ' Mira ', phone: '+355 69 222 2222' } })).emergencyContact).toEqual({
        name: 'Mira',
        phone: '+355 69 222 2222',
      });
    });

    it('needs the phone when there is a name, and the name when there is a phone', () => {
      expect(errorsOf(values({ emergencyContact: { name: 'Mira', phone: '' } }))).toEqual({ 'emergencyContact.phone': 'required' });
      expect(errorsOf(values({ emergencyContact: { name: '', phone: '+355 69 222 2222' } }))).toEqual({ 'emergencyContact.name': 'required' });
    });
  });

  it('maps the gender choice to the API value', () => {
    expect(schema.parse(values({ gender: 'female' })).gender).toBe('female');
    expect(schema.parse(values({ gender: '' })).gender).toBeNull();
  });
});

describe('patientToFormValues', () => {
  it('starts an empty, active patient when creating', () => {
    expect(patientToFormValues(undefined, FORMAT)).toMatchObject({
      firstName: '',
      gender: '',
      birthDate: '',
      photoUrl: null,
      allergies: { has: false, details: '' },
      emergencyContact: { name: '', phone: '' },
      status: 'active',
    });
  });

  it('writes the birth date in the chosen format and nulls as empty text', () => {
    const form = patientToFormValues(patient({ idNumber: null, emergencyContact: { name: 'Mira', phone: '+355 69 222 2222' } }), FORMAT);
    expect(form.birthDate).toBe('11/12/1990');
    expect(form.idNumber).toBe('');
    expect(form.emergencyContact).toEqual({ name: 'Mira', phone: '+355 69 222 2222' });
  });

  it('round-trips through the schema', () => {
    const original = patient({ allergies: { has: true, details: 'Penicillin' }, emergencyContact: { name: 'Mira', phone: '+355 69 222 2222' } });
    const back = schema.parse(patientToFormValues(original, FORMAT));
    expect(back).toMatchObject({
      firstName: original.firstName,
      birthDate: original.birthDate,
      allergies: original.allergies,
      emergencyContact: original.emergencyContact,
      status: original.status,
    });
  });
});

describe('PATIENT_STEPS', () => {
  it('covers every form field exactly once', () => {
    const covered = PATIENT_STEPS.flat();
    expect(new Set(covered).size).toBe(covered.length);
    const keys = Object.keys(patientToFormValues(undefined, FORMAT)).sort();
    const top = [...new Set(covered.map((path) => path.split('.')[0]))].sort();
    expect(top).toEqual(keys);
  });
});
