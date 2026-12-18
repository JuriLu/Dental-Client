import { describe, expect, it } from 'vitest';

import { requireSecureApiUrl } from './require-secure-api-url';

describe('requireSecureApiUrl', () => {
  it('accepts https anywhere', () => {
    expect(requireSecureApiUrl('https://api.example.com/api', false)).toBe('https://api.example.com/api');
    expect(requireSecureApiUrl('HTTPS://api.example.com/api', false)).toBe('HTTPS://api.example.com/api');
  });

  it('accepts plain http while developing', () => {
    expect(requireSecureApiUrl('http://192.168.1.20:3002/api', true)).toBe('http://192.168.1.20:3002/api');
  });

  it('rejects plain http outside development', () => {
    expect(() => requireSecureApiUrl('http://192.168.1.20:3002/api', false)).toThrow('https://');
    expect(() => requireSecureApiUrl('http://localhost:3002/api', false)).toThrow('https://');
  });
});
