import { ApiError } from './api-error';

/** 401: wrong credentials on login, or an expired/invalid token on any other call. */
export class UnauthorizedError extends ApiError {
  public override name: string = 'UnauthorizedError';

  public constructor(message: string) {
    super(401, 'Unauthorized', message);
  }
}
