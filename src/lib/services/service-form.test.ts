import { describe, expect, it } from 'vitest';

import { messages, service } from '@/test/fixtures';

import { createServiceSchema, serviceToFormValues } from './service-form';

const schema = createServiceSchema(messages);

describe('service form', () => {
  it('starts empty and active for a new service', () => {
    expect(serviceToFormValues()).toEqual({ name: '', translations: { en: '', it: '', sq: '' }, category: '', prices: { ALL: '', EUR: '' }, active: true });
  });

  it('round-trips an existing service', () => {
    const existing = service({ id: 's1', name: 'Filling', category: 'Restorative', prices: { ALL: 5000, EUR: 45.5 } });
    expect(schema.parse(serviceToFormValues(existing))).toEqual({
      name: 'Filling',
      translations: { en: null, it: null, sq: null },
      category: 'Restorative',
      prices: { ALL: 5000, EUR: 45.5 },
      active: true,
    });
  });

  it('accepts a decimal comma for EUR and stores an empty category as null', () => {
    const output = schema.parse({ name: ' Whitening ', translations: { en: '', it: ' Sbiancamento ', sq: '' }, category: '', prices: { ALL: '15000', EUR: '129,90' }, active: false });
    expect(output).toEqual({ name: 'Whitening', translations: { en: null, it: 'Sbiancamento', sq: null }, category: null, prices: { ALL: 15000, EUR: 129.9 }, active: false });
  });

  it('requires both prices; lek must be whole', () => {
    const result = schema.safeParse({ name: 'X', translations: { en: '', it: '', sq: '' }, category: '', prices: { ALL: '12.5', EUR: '' }, active: true });
    expect(result.success).toBe(false);
    const byPath = Object.fromEntries(result.error!.issues.map((issue) => [issue.path.join('.'), issue.message]));
    expect(byPath).toEqual({ 'prices.ALL': 'wholeNumber', 'prices.EUR': 'required' });
  });
});
