/**
 * Base of every error the API layer throws, so callers can write `error instanceof ApiError`.
 * Subclasses name the cases screens react to differently (see ./index.ts).
 */
export class ApiError extends Error {
  public override name: string = 'ApiError';
  /** HTTP status; `0` when the request never reached the server. */
  public readonly status: number;
  /** Machine-readable code from the server body (`error`), e.g. `ValidationError`. */
  public readonly code: string;

  public constructor(status: number, code: string, message: string, options?: ErrorOptions) {
    super(message, options);
    this.status = status;
    this.code = code;
  }

  /** 4xx: the request itself is wrong, so retrying it will not help. */
  public get isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }
}
