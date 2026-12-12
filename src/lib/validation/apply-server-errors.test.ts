import { describe, expect, it, vi } from 'vitest';

import { NetworkError, ValidationError } from '@/lib/api/errors';

import { applyServerErrors } from './apply-server-errors';

describe('applyServerErrors', () => {
  it('puts each server message under its field', () => {
    const setError = vi.fn();
    const applied = applyServerErrors(new ValidationError('Bad', { name: 'Required.', 'prices.EUR': 'Number ≥ 0 required.' }), setError);
    expect(applied).toBe(true);
    expect(setError.mock.calls).toEqual([
      ['name', { type: 'server', message: 'Required.' }],
      ['prices.EUR', { type: 'server', message: 'Number ≥ 0 required.' }],
    ]);
  });

  it('ignores other errors and validation errors without fields', () => {
    const setError = vi.fn();
    expect(applyServerErrors(new NetworkError(), setError)).toBe(false);
    expect(applyServerErrors(new ValidationError('Bad JSON'), setError)).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });
});
