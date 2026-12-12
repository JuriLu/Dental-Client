import { ApiError } from './api-error';

/** Field path as the server reports it, e.g. `name` or `invoice.prefix`. */
export type FieldErrors = Readonly<Record<string, string>>;

/** 400: the server rejected some fields. `fields` maps each field path to its message. */
export class ValidationError extends ApiError {
  public override name: string = 'ValidationError';
  public readonly fields: FieldErrors;

  public constructor(message: string, fields: FieldErrors = {}) {
    super(400, 'ValidationError', message);
    this.fields = fields;
  }

  public get fieldPaths(): string[] {
    return Object.keys(this.fields);
  }
}
