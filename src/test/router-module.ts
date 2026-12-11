/** Stands in for the `expo-router` module: jest.mock('expo-router', () => jest.requireActual('@/test/router-module')). */
import { expoRouterModule } from './mocks';

export const router = expoRouterModule.router;
export const useLocalSearchParams = expoRouterModule.useLocalSearchParams;
export const usePathname = expoRouterModule.usePathname;
