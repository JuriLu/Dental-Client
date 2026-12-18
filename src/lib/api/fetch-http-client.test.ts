import { describe, expect, it, vi } from 'vitest';

import { NetworkError, UnauthorizedError, ValidationError } from './errors';
import { FetchHttpClient, REQUEST_TIMEOUT_MS, SLOW_REQUEST_MS, type FetchFn } from './fetch-http-client';

function jsonResponse(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function setup(response: Response | Error): { client: FetchHttpClient; fetchFn: ReturnType<typeof vi.fn<FetchFn>> } {
  const fetchFn = vi.fn<FetchFn>(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  return { client: new FetchHttpClient({ baseUrl: 'http://api.test/api', fetchFn }), fetchFn };
}

describe('FetchHttpClient', () => {
  it('GETs JSON and returns the parsed body', async () => {
    const { client, fetchFn } = setup(jsonResponse(200, [{ id: 's1' }]));
    await expect(client.request('/services', { query: { active: true } })).resolves.toEqual([{ id: 's1' }]);
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe('http://api.test/api/services?active=true');
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
    expect(init.headers).toEqual({ Accept: 'application/json' });
  });

  describe('requestPage', () => {
    it('returns the items and the total from X-Total-Count', async () => {
      const response = new Response(JSON.stringify([{ id: 'p1' }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'X-Total-Count': '42' },
      });
      const { client, fetchFn } = setup(response);
      await expect(client.requestPage('/patients', { query: { _page: 1, _limit: 20 } })).resolves.toEqual({
        items: [{ id: 'p1' }],
        total: 42,
      });
      expect(fetchFn.mock.calls[0]![0]).toBe('http://api.test/api/patients?_page=1&_limit=20');
    });

    it('has a null total when the header is missing or not a number', async () => {
      await expect(setup(jsonResponse(200, [])).client.requestPage('/patients')).resolves.toEqual({ items: [], total: null });
      const odd = new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json', 'X-Total-Count': 'many' } });
      await expect(setup(odd).client.requestPage('/patients')).resolves.toEqual({ items: [], total: null });
    });

    it('still turns HTTP errors into typed errors', async () => {
      await expect(setup(jsonResponse(401, { code: 'Unauthorized' })).client.requestPage('/patients')).rejects.toBeInstanceOf(
        UnauthorizedError,
      );
    });
  });

  it('gives up with a NetworkError when the server never answers', async () => {
    vi.useFakeTimers();
    const fetchFn = vi.fn<FetchFn>(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );
    const client = new FetchHttpClient({ baseUrl: 'http://api.test', fetchFn });
    const failure = expect(client.request('/slow')).rejects.toBeInstanceOf(NetworkError);
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    await failure;
    vi.useRealTimers();
  });

  it('reports a slow request once, and again as not slow when it ends', async () => {
    vi.useFakeTimers();
    const resolvers: ((response: Response) => void)[] = [];
    const fetchFn = vi.fn<FetchFn>(() => new Promise((resolve) => resolvers.push(resolve)));
    const onSlowChange = vi.fn();
    const client = new FetchHttpClient({ baseUrl: 'http://api.test', fetchFn, onSlowChange });
    const first = client.request('/a');
    const second = client.request('/b');
    await vi.advanceTimersByTimeAsync(SLOW_REQUEST_MS - 1);
    expect(onSlowChange).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(onSlowChange.mock.calls).toEqual([[true]]);
    resolvers[0]!(jsonResponse(200, {}));
    await first;
    expect(onSlowChange).toHaveBeenCalledTimes(1);
    resolvers[1]!(jsonResponse(200, {}));
    await second;
    expect(onSlowChange.mock.calls).toEqual([[true], [false]]);
    vi.useRealTimers();
  });

  it('does not report a request that answers quickly', async () => {
    const onSlowChange = vi.fn();
    const client = new FetchHttpClient({
      baseUrl: 'http://api.test',
      fetchFn: async () => jsonResponse(200, {}),
      onSlowChange,
    });
    await client.request('/a');
    expect(onSlowChange).not.toHaveBeenCalled();
  });

  it('sends a JSON body and the bearer token', async () => {
    const { client, fetchFn } = setup(jsonResponse(201, { id: 's9' }));
    client.setAuthToken('mock.abc');
    await client.request('/services', { method: 'POST', body: { name: 'X' } });
    const [, init] = fetchFn.mock.calls[0]!;
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"name":"X"}');
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json', Authorization: 'Bearer mock.abc' });
  });

  it('resolves undefined for 204 No Content', async () => {
    const { client } = setup(new Response(null, { status: 204 }));
    await expect(client.request('/auth/logout', { method: 'POST' })).resolves.toBeUndefined();
  });

  it('throws ValidationError with the field messages on 400', async () => {
    const { client } = setup(jsonResponse(400, { error: 'ValidationError', message: 'Bad', fields: { name: 'Required.' } }));
    const error = await client.request('/services', { method: 'POST', body: {} }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).fields).toEqual({ name: 'Required.' });
  });

  it('wraps a failed fetch in NetworkError', async () => {
    const { client } = setup(new TypeError('Failed to fetch'));
    await expect(client.request('/me')).rejects.toBeInstanceOf(NetworkError);
  });

  it('lets an aborted request reject with the AbortError itself', async () => {
    const abort = new DOMException('Aborted', 'AbortError');
    const { client } = setup(abort);
    await expect(client.request('/me')).rejects.toBe(abort);
  });

  it('calls the unauthorized handler on 401 only when a token was sent', async () => {
    const onUnauthorized = vi.fn();

    const anonymous = setup(jsonResponse(401, { message: 'Invalid email or password.' }));
    anonymous.client.setUnauthorizedHandler(onUnauthorized);
    await expect(anonymous.client.request('/auth/login', { method: 'POST' })).rejects.toBeInstanceOf(UnauthorizedError);
    expect(onUnauthorized).not.toHaveBeenCalled();

    const signedIn = setup(jsonResponse(401, { message: 'Token expired.' }));
    signedIn.client.setUnauthorizedHandler(onUnauthorized);
    signedIn.client.setAuthToken('mock.expired');
    await expect(signedIn.client.request('/me')).rejects.toBeInstanceOf(UnauthorizedError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('stops sending the token after sign-out', async () => {
    const { client, fetchFn } = setup(jsonResponse(200, {}));
    client.setAuthToken('mock.abc');
    client.setAuthToken(null);
    await client.request('/dashboard');
    expect(fetchFn.mock.calls[0]![1].headers).not.toHaveProperty('Authorization');
  });
});
