import type { HttpClient, QueryParams } from '../http-client';

/**
 * REST operations shared by every collection resource (`/things`, `/things/:id`).
 * Subclasses only name the path and add resource-specific calls.
 */
export abstract class CrudRepository<
  TEntity extends { id: string },
  TInput,
  TQuery extends QueryParams = QueryParams,
> {
  protected abstract readonly path: string;

  public constructor(protected readonly http: HttpClient) {}

  public list(query?: TQuery, signal?: AbortSignal): Promise<TEntity[]> {
    return this.http.request<TEntity[]>(this.path, { query, signal });
  }

  public get(id: string, signal?: AbortSignal): Promise<TEntity> {
    return this.http.request<TEntity>(this.itemPath(id), { signal });
  }

  public create(input: TInput): Promise<TEntity> {
    return this.http.request<TEntity>(this.path, { method: 'POST', body: input });
  }

  /** Full replace (PUT): send every field. */
  public replace(id: string, input: TInput): Promise<TEntity> {
    return this.http.request<TEntity>(this.itemPath(id), { method: 'PUT', body: input });
  }

  /** Partial update (PATCH). */
  public update(id: string, patch: Partial<TInput>): Promise<TEntity> {
    return this.http.request<TEntity>(this.itemPath(id), { method: 'PATCH', body: patch });
  }

  public remove(id: string): Promise<void> {
    return this.http.request<void>(this.itemPath(id), { method: 'DELETE' });
  }

  protected itemPath(id: string): string {
    return `${this.path}/${encodeURIComponent(id)}`;
  }
}
