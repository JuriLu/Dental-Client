import { ApiError } from './api-error';

/** 404: the record does not exist (deleted elsewhere, or a bad link). */
export class NotFoundError extends ApiError {
  public override name: string = 'NotFoundError';

  public constructor(message: string) {
    super(404, 'NotFound', message);
  }
}
