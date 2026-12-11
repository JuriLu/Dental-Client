import { ApiError } from './api-error';

/** 409: the action is refused because of related data (e.g. deleting a patient with history). */
export class ConflictError extends ApiError {
  public override name: string = 'ConflictError';

  public constructor(message: string) {
    super(409, 'Conflict', message);
  }
}
