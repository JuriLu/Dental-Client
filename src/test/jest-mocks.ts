/**
 * Runs before every UI test file (jest.config.js `setupFiles`): module mocks for native-only packages.
 * - AsyncStorage: the package's official in-memory mock (the native module doesn't exist under Jest).
 * - safe-area-context: its official mock (insets are all 0).
 */
import { jest } from '@jest/globals';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual<{ default: unknown }>('react-native-safe-area-context/jest/mock').default,
);
