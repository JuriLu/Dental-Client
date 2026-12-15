import { describe, expect, it } from 'vitest';

import { buildUrl } from './build-url';

describe('buildUrl', () => {
  it('joins base and path', () => {
    expect(buildUrl('http://localhost:3002/api', '/services')).toBe('http://localhost:3002/api/services');
  });

  it('ignores trailing slashes on the base URL', () => {
    expect(buildUrl('http://host/api//', '/me')).toBe('http://host/api/me');
  });

  it('encodes query values and skips undefined and null', () => {
    const url = buildUrl('http://host', '/services', { q: 'a&b c', active: true, page: 2, category: undefined, x: null });
    expect(url).toBe('http://host/services?q=a%26b+c&active=true&page=2');
  });

  it('repeats the key for array values', () => {
    expect(buildUrl('http://host', '/appointments', { status: ['scheduled', 'confirmed'] })).toBe(
      'http://host/appointments?status=scheduled&status=confirmed',
    );
  });

  it('adds no "?" when the query is empty', () => {
    expect(buildUrl('http://host', '/clinic', {})).toBe('http://host/clinic');
  });
});
