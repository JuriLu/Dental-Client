import type { LoginResponse, User, UserUpdate } from '@/types/api';

import type { HttpClient } from '../http-client';

/** Sign-in and the signed-in user's own profile (`/auth/*`, `/me`). */
export class AuthRepository {
  public constructor(private readonly http: HttpClient) {}

  public login(email: string, password: string): Promise<LoginResponse> {
    return this.http.request<LoginResponse>('/auth/login', { method: 'POST', body: { email, password } });
  }

  public logout(): Promise<void> {
    return this.http.request<void>('/auth/logout', { method: 'POST' });
  }

  public me(signal?: AbortSignal): Promise<User> {
    return this.http.request<User>('/me', { signal });
  }

  public updateMe(patch: UserUpdate): Promise<User> {
    return this.http.request<User>('/me', { method: 'PATCH', body: patch });
  }
}
