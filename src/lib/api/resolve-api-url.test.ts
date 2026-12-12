import { describe, expect, it } from 'vitest';

import { resolveApiUrl } from './resolve-api-url';

describe('resolveApiUrl', () => {
  it('swaps localhost for the computer serving the app', () => {
    expect(resolveApiUrl('http://localhost:3001/api', '192.168.1.20:8081')).toBe('http://192.168.1.20:3001/api');
    expect(resolveApiUrl('http://127.0.0.1:3001/api', '192.168.1.20:8081')).toBe('http://192.168.1.20:3001/api');
  });

  it('keeps an address that was set on purpose', () => {
    expect(resolveApiUrl('http://10.0.2.2:3001/api', '192.168.1.20:8081')).toBe('http://10.0.2.2:3001/api');
    expect(resolveApiUrl('http://localhost.example.com/api', '192.168.1.20:8081')).toBe('http://localhost.example.com/api');
  });

  it('keeps localhost without a usable dev server address', () => {
    expect(resolveApiUrl('http://localhost:3001/api', undefined)).toBe('http://localhost:3001/api');
    expect(resolveApiUrl('http://localhost:3001/api', 'localhost:8081')).toBe('http://localhost:3001/api');
  });
});
