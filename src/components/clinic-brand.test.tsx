import { describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { api } from '@/lib/api';
import { clinic } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { renderWithProviders } from '@/test/render';

import { ClinicBrand } from './clinic-brand';

describe('ClinicBrand', () => {
  it('shows the app name until the clinic is loaded, then the clinic name', async () => {
    jest.spyOn(api.clinic, 'get').mockResolvedValue({ ...clinic, name: 'Smile Studio' });
    await renderWithProviders(<ClinicBrand />);
    expect(screen.getByText(t('common.appName'))).toBeOnTheScreen();
    expect(await screen.findByText('Smile Studio')).toBeOnTheScreen();
  });
});
