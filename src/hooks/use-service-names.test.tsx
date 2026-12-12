import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, waitFor } from '@testing-library/react-native';

import { api } from '@/lib/api';
import i18n from '@/lib/i18n';
import { service } from '@/test/fixtures';
import { resetAuth } from '@/test/mocks';
import { renderHookWithProviders } from '@/test/render';

import { useServiceNames } from './use-service-names';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const filling = service({ id: 's1', name: 'Filling', translations: { en: null, it: 'Otturazione', sq: null } });

beforeEach(() => {
  resetAuth();
});

afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

describe('useServiceNames', () => {
  it('names services and reasons in the UI language, free text as entered', async () => {
    await i18n.changeLanguage('it');
    jest.spyOn(api.services, 'list').mockResolvedValue([filling]);
    const { result } = await renderHookWithProviders(() => useServiceNames());
    const reasons = [{ serviceId: 's1', label: 'Filling' }, { serviceId: null, label: 'Tooth 36' }];
    expect(result.current.service(filling)).toBe('Otturazione');
    await waitFor(() => expect(result.current.reasons(reasons)).toBe('Otturazione, Tooth 36'));
  });

  it('falls back to the booked text for a deleted service', async () => {
    jest.spyOn(api.services, 'list').mockResolvedValue([]);
    const { result } = await renderHookWithProviders(() => useServiceNames());
    expect(result.current.reason({ serviceId: 'gone', label: 'Whitening' })).toBe('Whitening');
  });
});
