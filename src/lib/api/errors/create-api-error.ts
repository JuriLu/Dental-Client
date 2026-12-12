import { ApiError } from './api-error';
import { ConflictError } from './conflict-error';
import { NotFoundError } from './not-found-error';
import { UnauthorizedError } from './unauthorized-error';
import { ValidationError, type FieldErrors } from './validation-error';

type ErrorBody = { code?: string; message?: string; fields: FieldErrors };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reads the server's `{ error, message, fields }` body defensively: any part may be missing or malformed. */
export function readErrorBody(body: unknown): ErrorBody {
  if (!isRecord(body)) return { fields: {} };
  const fields: Record<string, string> = {};
  if (isRecord(body.fields)) {
    for (const [path, message] of Object.entries(body.fields)) {
      if (typeof message === 'string') fields[path] = message;
    }
  }
  return {
    code: typeof body.error === 'string' ? body.error : undefined,
    message: typeof body.message === 'string' ? body.message : undefined,
    fields,
  };
}

/** Turns a failed HTTP response into the matching ApiError subclass. */
export function createApiError(status: number, body: unknown): ApiError {
  const { code, message = `Request failed with status ${status}`, fields } = readErrorBody(body);
  switch (status) {
    case 400:
      return new ValidationError(message, fields);
    case 401:
      return new UnauthorizedError(message);
    case 404:
      return new NotFoundError(message);
    case 409:
      return new ConflictError(message);
    default:
      return new ApiError(status, code ?? 'HttpError', message);
  }
}
