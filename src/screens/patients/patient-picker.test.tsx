import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api } from '@/lib/api';
import { patient, patientSummary } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';

import { PatientPicker } from './patient-picker';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

beforeEach(() => resetAuth());

describe('PatientPicker', () => {
  it('shows a placeholder, then lists active patients at once when opened', async () => {
    const listPage = jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [patient({ id: 'p1' })], total: 1 });
    await renderWithProviders(<PatientPicker value={null} onChange={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(t('patients.pickerPlaceholder')) }));
    expect(await screen.findByText('Ana Berisha')).toBeOnTheScreen();
    expect(listPage).toHaveBeenCalledWith(expect.objectContaining({ status: 'active', q: undefined }), expect.anything());
  });

  it('hands back the chosen patient and closes', async () => {
    const ana = patient({ id: 'p1' });
    jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [ana], total: 1 });
    const onChange = jest.fn();
    await renderWithProviders(<PatientPicker value={null} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(t('patients.pickerPlaceholder')) }));
    await fireEvent.press(await screen.findByRole('button', { name: /Ana Berisha, P-0001/ }));
    expect(onChange).toHaveBeenCalledWith(ana);
  });

  it('searches on the server', async () => {
    const listPage = jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [], total: 0 });
    await renderWithProviders(<PatientPicker value={null} onChange={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(t('patients.pickerPlaceholder')) }));
    await fireEvent.changeText(await screen.findByLabelText(t('patients.pickerSearch')), 'kola');
    await waitFor(() => expect(listPage).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'kola' }), expect.anything()));
    expect(await screen.findByText(t('patients.pickerEmpty'))).toBeOnTheScreen();
  });

  it('shows the selected patient and can clear it', async () => {
    jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [], total: 0 });
    const onChange = jest.fn();
    await renderWithProviders(<PatientPicker value={patientSummary} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(patientSummary.lastName) }));
    await fireEvent.press(await screen.findByRole('button', { name: t('common.clear') }));
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
