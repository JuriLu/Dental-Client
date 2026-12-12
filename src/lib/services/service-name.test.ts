import { describe, expect, it } from 'vitest';

import { service } from '@/test/fixtures';

import { allServiceNames, reasonLabel, serviceName } from './service-name';

const cleaning = service({ id: 's1', name: 'Cleaning', translations: { en: null, it: 'Pulizia', sq: '  ' } });

describe('serviceName', () => {
  it('uses the translation, or the main name when it is empty', () => {
    expect(serviceName(cleaning, 'it')).toBe('Pulizia');
    expect(serviceName(cleaning, 'sq')).toBe('Cleaning');
    expect(serviceName(cleaning, 'en')).toBe('Cleaning');
  });

  it('lists every name for search', () => {
    expect(allServiceNames(cleaning)).toContain('Pulizia');
  });
});

describe('reasonLabel', () => {
  const services = new Map([[cleaning.id, cleaning]]);

  it('shows a service reason in the reader’s language', () => {
    expect(reasonLabel({ serviceId: 's1', label: 'Cleaning' }, services, 'it')).toBe('Pulizia');
  });

  it('shows free text, or a deleted service, as entered', () => {
    expect(reasonLabel({ serviceId: null, label: 'Pain' }, services, 'it')).toBe('Pain');
    expect(reasonLabel({ serviceId: 'gone', label: 'Old service' }, services, 'it')).toBe('Old service');
  });
});
