/**
 * Outside development the API must be reached over HTTPS: patient data must not travel in plain text.
 * @throws if `url` is `http://` and this is not a development build.
 */
export function requireSecureApiUrl(url: string, isDevelopment: boolean): string {
  if (!isDevelopment && !url.toLowerCase().startsWith('https://')) {
    throw new Error(`EXPO_PUBLIC_API_URL must start with https:// in a production build (got "${url}").`);
  }
  return url;
}
