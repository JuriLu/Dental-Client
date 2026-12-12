import { describe, expect, it } from 'vitest';

import { ApiError } from './api-error';
import { ConflictError } from './conflict-error';
import { errorMessageKey } from './error-message-key';
import { NetworkError } from './network-error';
import { NotFoundError } from './not-found-error';
import { UnauthorizedError } from './unauthorized-error';
import { ValidationError } from './validation-error';

describe('API errors', () => {
  it.each([
    [new ConflictError('m'), 'ConflictError', 409],
    [new NotFoundError('m'), 'NotFoundError', 404],
    [new UnauthorizedError('m'), 'UnauthorizedError', 401],
    [new ValidationError('m'), 'ValidationError', 400],
    [new NetworkError(), 'NetworkError', 0],
  ])('%s is an ApiError with its name and status', (error, name, status) => {
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe(name);
    expect(error.status).toBe(status);
  });

  it('counts only 4xx as the client’s fault', () => {
    expect(new ApiError(400, 'x', 'm').isClientError).toBe(true);
    expect(new ApiError(499, 'x', 'm').isClientError).toBe(true);
    expect(new ApiError(500, 'x', 'm').isClientError).toBe(false);
    expect(new NetworkError().isClientError).toBe(false);
  });

  it('keeps the cause of a network failure', () => {
    const cause = new TypeError('offline');
    expect(new NetworkError({ cause }).cause).toBe(cause);
  });

  it('lists the rejected fields', () => {
    expect(new ValidationError('m', { name: 'required', 'invoice.prefix': 'bad' }).fieldPaths).toEqual(['name', 'invoice.prefix']);
    expect(new ValidationError('m').fieldPaths).toEqual([]);
  });

  it('words a network failure differently from any other', () => {
    expect(errorMessageKey(new NetworkError())).toBe('common.networkError');
    expect(errorMessageKey(new ConflictError('m'))).toBe('common.errorGeneric');
    expect(errorMessageKey(new Error('x'))).toBe('common.errorGeneric');
  });
});
