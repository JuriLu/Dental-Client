/**
 * Jest runs the UI tests (`*.test.tsx`: components, hooks, screens) with the jest-expo preset.
 * Vitest (vitest.config.mts) runs the plain TypeScript tests (`*.test.ts`) in src/lib.
 * The two never pick up each other's files because of the extension split.
 */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/src/**/*.test.tsx'],
  setupFiles: ['<rootDir>/src/test/jest-mocks.ts'],
  setupFilesAfterEnv: ['<rootDir>/src/test/jest-setup.ts'],
  moduleNameMapper: {
    '^country-flag-icons/3x2/.*\\.svg$': '<rootDir>/src/test/asset-stub.js',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  clearMocks: true,
  // Cold transforms of react-native on a busy machine can take a while on the first test of a file.
  testTimeout: 20000,
};
