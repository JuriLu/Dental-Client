/**
 * The seam between the app and the backend. Repositories depend on this interface only, so the
 * json-server mock, the future MongoDB API, or a test fake can sit behind it.
 */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type QueryValue = string | number | boolean | null | undefined | readonly (string | number)[];

/** `undefined`/`null` values are left out; arrays repeat the key (`?status=a&status=b`). */
export type QueryParams = Readonly<Record<string, QueryValue>>;

export type RequestOptions = {
  method?: HttpMethod;
  /** Serialised as JSON. */
  body?: unknown;
  query?: QueryParams;
  signal?: AbortSignal;
};

export interface HttpClient {
  /**
   * Sends a request and resolves with the parsed JSON body (`undefined` for 204).
   * The caller names the response type `T`; the body is not validated at runtime.
   * @throws ApiError (or a subclass) for every failure.
   */
  request<T>(path: string, options?: RequestOptions): Promise<T>;
  /** Bearer token for every following request; `null` signs out. */
  setAuthToken(token: string | null): void;
  /** Called when a request made *with* a token gets 401 (the session expired). */
  setUnauthorizedHandler(handler: (() => void) | null): void;
}
