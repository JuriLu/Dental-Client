import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Extends `app.json`. The one thing that depends on the build: whether the Android app may use plain `http://`.
 * Local development (Expo Go, `expo run:android`, the EAS `development` profile) talks to the API on the
 * computer over the Wi-Fi, which is `http://`. The `preview` and `production` EAS builds talk to the hosted
 * API over HTTPS only, so cleartext traffic is switched off there.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const profile = process.env.EAS_BUILD_PROFILE;
  const releaseBuild = profile === 'preview' || profile === 'production';
  return {
    ...config,
    name: config.name ?? 'Saranda Dental Center',
    slug: config.slug ?? 'manadent',
    plugins: [
      ...(config.plugins ?? []),
      ['expo-build-properties', { android: { usesCleartextTraffic: !releaseBuild } }],
    ],
  };
};
