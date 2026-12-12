import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { ValidationError } from '@/lib/api/errors';

/**
 * Shows the server's field errors (400) under the matching inputs. Form values mirror the API
 * shape, so server paths like `invoice.prefix` are form paths too.
 * @returns `true` if the error was a validation error and was applied.
 */
export function applyServerErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>): boolean {
  if (!(error instanceof ValidationError) || error.fieldPaths.length === 0) return false;
  for (const [path, message] of Object.entries(error.fields)) {
    // The server is the authority on its paths; an unknown path is simply not shown under a field.
    setError(path as Path<T>, { type: 'server', message });
  }
  return true;
}
