/** Where the session token is kept on this device. One implementation per platform. */
export interface TokenStorage {
  get(): Promise<string | null>;
  set(token: string): Promise<void>;
  clear(): Promise<void>;
}

export const TOKEN_KEY = 'manadent.token';
