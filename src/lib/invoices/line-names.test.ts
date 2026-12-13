import { describe, expect, it } from 'vitest';

import { service } from '@/test/fixtures';

import { localizedDescription } from './line-names';

const services = [service({ id: 's1', name: 'Consultation', translations: { en: null, it: 'Consulenza', sq: 'Konsultë' } })];

describe('localizedDescription', () => {
  it('translates a price-list name, whichever language it was written in', () => {
    expect(localizedDescription({ serviceId: 's1', description: 'Consultation' }, services, 'sq')).toBe('Konsultë');
    expect(localizedDescription({ serviceId: 's1', description: 'Konsultë' }, services, 'it')).toBe('Consulenza');
    expect(localizedDescription({ serviceId: 's1', description: 'Konsultë' }, services, 'en')).toBe('Consultation');
  });

  it('keeps text that is not a price-list name', () => {
    expect(localizedDescription({ serviceId: 's1', description: 'Second consultation' }, services, 'it')).toBe('Second consultation');
    expect(localizedDescription({ serviceId: null, description: 'Consultation' }, services, 'it')).toBe('Consultation');
  });
});
