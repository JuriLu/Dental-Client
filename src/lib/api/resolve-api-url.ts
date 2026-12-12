const LOCAL_HOST = /^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/;

/**
 * On a phone, `localhost` means the phone. During development the computer that serves the app
 * (`devServerHost`, e.g. `192.168.1.20:8081`) is also the one running the API, so use its address.
 */
export function resolveApiUrl(url: string, devServerHost: string | undefined): string {
  const host = devServerHost?.split(':')[0];
  if (!host || host === 'localhost' || host === '127.0.0.1') return url;
  return url.replace(LOCAL_HOST, `$1${host}`);
}
