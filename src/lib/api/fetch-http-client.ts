import { buildUrl } from './build-url';
import { createApiError, NetworkError } from './errors';
import type { HttpClient, Page, RequestOptions } from './http-client';

/** Long enough for a sleeping free-tier host to wake up (about a minute), but finite. */
export const REQUEST_TIMEOUT_MS = 75_000;

/** A request still waiting after this long is "slow": the UI says the server is starting. */
export const SLOW_REQUEST_MS = 4_000;

export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

export type FetchHttpClientOptions = {
  baseUrl: string;
  /** Injected in tests. Defaults to the global `fetch`, looked up at call time. */
  fetchFn?: FetchFn;
  /** Called with `true` when a request turns slow and `false` once no slow request is left. */
  onSlowChange?: (slow: boolean) => void;
};

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

/** HttpClient over `fetch` with JSON bodies and a bearer token. Works the same on Android and web. */
export class FetchHttpClient implements HttpClient {
  private readonly baseUrl: string;
  private readonly fetchFn: FetchFn;
  private token: string | null = null;
  private readonly onSlowChange: ((slow: boolean) => void) | undefined;
  private unauthorizedHandler: (() => void) | null = null;
  private slowCount: number = 0;

  public constructor({ baseUrl, fetchFn = (url, init) => fetch(url, init), onSlowChange }: FetchHttpClientOptions) {
    this.baseUrl = baseUrl;
    this.fetchFn = fetchFn;
    this.onSlowChange = onSlowChange;
  }

  public setAuthToken(token: string | null): void {
    this.token = token;
  }

  public setUnauthorizedHandler(handler: (() => void) | null): void {
    this.unauthorizedHandler = handler;
  }

  public async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { data } = await this.fetchJson<T>(path, options);
    return data;
  }

  public async requestPage<T>(path: string, options: RequestOptions = {}): Promise<Page<T>> {
    const { data, response } = await this.fetchJson<T[]>(path, options);
    const total = Number.parseInt(response.headers.get('X-Total-Count') ?? '', 10);
    return { items: data, total: Number.isNaN(total) ? null : total };
  }

  private async fetchJson<T>(path: string, options: RequestOptions): Promise<{ data: T; response: Response }> {
    const response = await this.send(path, options);
    if (response.status === 204) return { data: undefined as T, response };

    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      // Only a request that carried a token can mean "session expired"; a failed login is just a 401.
      if (response.status === 401 && this.token !== null) this.unauthorizedHandler?.();
      throw createApiError(response.status, data);
    }
    return { data: data as T, response };
  }

  private async send(path: string, { method = 'GET', body, query, signal }: RequestOptions): Promise<Response> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.token !== null) headers.Authorization = `Bearer ${this.token}`;

    // A server that never answers must not leave the app waiting (e.g. on the splash screen).
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);
    let slow = false;
    const slowTimer = setTimeout(() => {
      slow = true;
      this.slowCount += 1;
      if (this.slowCount === 1) this.onSlowChange?.(true);
    }, SLOW_REQUEST_MS);
    const cancel = (): void => controller.abort();
    if (signal?.aborted) controller.abort();
    signal?.addEventListener('abort', cancel);

    try {
      return await this.fetchFn(buildUrl(this.baseUrl, path, query), {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (cause) {
      if (isAbortError(cause) && !timedOut) throw cause; // React Query cancelled it: not a failure
      throw new NetworkError({ cause });
    } finally {
      clearTimeout(timer);
      clearTimeout(slowTimer);
      if (slow) {
        this.slowCount -= 1;
        if (this.slowCount === 0) this.onSlowChange?.(false);
      }
      signal?.removeEventListener('abort', cancel);
    }
  }
}
