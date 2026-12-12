/**
 * Unit tests (Vitest). Scope: the non-UI layer — API client and repositories, error mapping,
 * validation schemas, formatters, list logic, storage, translations. These modules import no
 * react-native code, so they run in plain Node without mocks. See docs/INSTRUCTIONS.md §4.6.
 */
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // Same alias as tsconfig.json `paths`.
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    restoreMocks: true,
  },
});
