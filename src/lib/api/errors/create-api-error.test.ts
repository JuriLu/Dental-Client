import { describe, expect, it } from 'vitest';

import { ApiError } from './api-error';
import { ConflictError } from './conflict-error';
import { createApiError, readErrorBody } from './create-api-error';
import { errorMessageKey } from './error-message-key';
import { NetworkError } from './network-error';
import { NotFoundError } from './not-found-error';
import { UnauthorizedError } from './unauthorized-error';
import { ValidationError } from './validation-error';

describe('createApiError', () => {
  it.each([
    [400, ValidationError],
    [401, UnauthorizedError],
    [404, NotFoundError],
    [409, ConflictError],
  ])('maps %i to its own subclass', (status, Type) => {
    const error = createApiError(status, { message: 'm' });
    expect(error).toBeInstanceOf(Type);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(status);
    expect(error.message).toBe('m');
  });

  it('keeps other statuses as a plain ApiError with the server code', () => {
    const error = createApiError(500, { error: 'Boom', message: 'Server exploded' });
    expect(error.constructor).toBe(ApiError);
    expect(error.code).toBe('Boom');
    expect(error.isClientError).toBe(false);
  });

  it('carries field errors on a ValidationError', () => {
    const error = createApiError(400, {
      error: 'ValidationError',
      message: 'Some fields are invalid.',
      fields: { name: 'Required.', 'invoice.prefix': 'Required.' },
    });
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).fields).toEqual({ name: 'Required.', 'invoice.prefix': 'Required.' });
    expect((error as ValidationError).fieldPaths).toEqual(['name', 'invoice.prefix']);
  });

  it('survives a body that is not JSON or not the expected shape', () => {
    expect(createApiError(502, null).message).toBe('Request failed with status 502');
    expect(createApiError(400, 'oops')).toBeInstanceOf(ValidationError);
    expect(readErrorBody({ fields: { a: 1, b: 'ok' }, message: 42 })).toEqual({
      code: undefined,
      message: undefined,
      fields: { b: 'ok' },
    });
  });
});

describe('errorMessageKey', () => {
  it('says "network" only for network errors', () => {
    expect(errorMessageKey(new NetworkError())).toBe('common.networkError');
    expect(errorMessageKey(new NotFoundError('x'))).toBe('common.errorGeneric');
    expect(errorMessageKey(new Error('x'))).toBe('common.errorGeneric');
    expect(errorMessageKey('x')).toBe('common.errorGeneric');
  });
});
