import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api, NetworkError, ValidationError } from '@/lib/api';
import i18n from '@/lib/i18n';
import { clinic } from '@/test/fixtures';
import { resetAuth } from '@/test/mocks';
import { t } from '@/test/i18n';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { ClinicScreen } from './index';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const saveLabel = (): string => t('common.saveChanges');

beforeEach(() => {
  resetAuth();
  setWindowWidth(390);
});

async function loaded(): Promise<void> {
  await screen.findByLabelText(t('clinic.name'));
}

async function typeInto(label: string, value: string): Promise<void> {
  await fireEvent.changeText(screen.getByLabelText(label), value);
}

describe('ClinicScreen loading', () => {
  it('shows a retryable error when the profile cannot load', async () => {
    const get = jest.spyOn(api.clinic, 'get').mockRejectedValue(new NetworkError());
    await renderWithProviders(<ClinicScreen />);
    expect(await screen.findByText(t('common.networkError'))).toBeOnTheScreen();
    get.mockResolvedValue(clinic);
    await fireEvent.press(screen.getByRole('button', { name: t('common.retry') }));
    await loaded();
  });
});

describe('ClinicScreen form', () => {
  beforeEach(() => {
    jest.spyOn(api.clinic, 'get').mockResolvedValue(clinic);
  });

  it('shows the saved profile and when it was last saved', async () => {
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    expect(screen.getByLabelText(t('clinic.name')).props.value).toBe('ManaDent');
    expect(screen.getByLabelText(t('clinic.firstName')).props.value).toBe('Juri');
    expect(screen.getByLabelText(t('clinic.appointmentMinutes')).props.value).toBe('30');
    expect(screen.getByLabelText(t('clinic.opensAt')).props.value).toBe('08:00');
    expect(screen.getByText(i18n.t('clinic.lastSaved', { date: '11/11/2026' }))).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: saveLabel() })).toBeDisabled();
  });

  it('offers a signature for the pro-formas next to the dentist', async () => {
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    expect(screen.getByText(t('clinic.sectionSignature'))).toBeOnTheScreen();
    expect(screen.getByText(t('clinic.noSignature'))).toBeOnTheScreen();
    expect(screen.getByText(t('clinic.signatureHint'))).toBeOnTheScreen();
  });

  it('previews the next invoice number from the prefix', async () => {
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    const year = new Date().getFullYear();
    expect(screen.getByText(i18n.t('clinic.invoicePrefixHint', { example: `PF-${year}-0003` }))).toBeOnTheScreen();
    await typeInto(t('clinic.invoicePrefix'), 'MD');
    expect(screen.getByText(i18n.t('clinic.invoicePrefixHint', { example: `MD-${year}-0003` }))).toBeOnTheScreen();
  });

  it('suggests the dentist’s invoice name from first and last name', async () => {
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    await typeInto(t('clinic.firstName'), 'Elira');
    await typeInto(t('clinic.lastName'), 'Hoxha');
    expect(screen.getByLabelText(t('clinic.displayName')).props.placeholder).toBe('Dr. Elira Hoxha');
  });

  it('marks the form as changed and enables Save', async () => {
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    await typeInto(t('clinic.city'), 'Durrës');
    expect(screen.getByText(t('common.unsavedChanges'))).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: saveLabel() })).toBeEnabled();
  });

  it('refuses to save an empty name', async () => {
    const replace = jest.spyOn(api.clinic, 'replace');
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    await typeInto(t('clinic.name'), '');
    await fireEvent.press(screen.getByRole('button', { name: saveLabel() }));
    expect(await screen.findByText(t('common.required'))).toBeOnTheScreen();
    expect(screen.getAllByText(t('common.fixErrors'))).toHaveLength(2); // save bar + toast
    expect(replace).not.toHaveBeenCalled();
  });

  it('refuses a closing time that is not after opening', async () => {
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    await typeInto(t('clinic.closesAt'), '07:00');
    await fireEvent.press(screen.getByRole('button', { name: saveLabel() }));
    expect(await screen.findByText(t('validation.endAfterStart'))).toBeOnTheScreen();
  });

  it('saves the changes, confirms, and goes back to a clean form', async () => {
    const saved = { ...clinic, city: 'Durrës', updatedAt: '2026-12-11T10:00:00.000Z' };
    const replace = jest.spyOn(api.clinic, 'replace').mockResolvedValue(saved);
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    await typeInto(t('clinic.city'), 'Durrës');
    await fireEvent.press(screen.getByRole('button', { name: saveLabel() }));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(replace.mock.calls[0]?.[0]).toMatchObject({ city: 'Durrës', defaultAppointmentMinutes: 30, invoice: { prefix: 'PF', nextNumber: 3 } });
    expect(await screen.findByText(t('clinic.saved'))).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: saveLabel() })).toBeDisabled();
  });

  it('sends numbers, not text, for the numeric fields', async () => {
    const replace = jest.spyOn(api.clinic, 'replace').mockResolvedValue(clinic);
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    await typeInto(t('clinic.appointmentMinutes'), '45');
    await typeInto(t('clinic.validityDays'), '14');
    await fireEvent.press(screen.getByRole('button', { name: saveLabel() }));
    await waitFor(() => expect(replace).toHaveBeenCalled());
    const sent = replace.mock.calls[0]?.[0];
    expect(sent?.defaultAppointmentMinutes).toBe(45);
    expect(sent?.invoice.validityDays).toBe(14);
  });

  it('changes the default currency', async () => {
    const replace = jest.spyOn(api.clinic, 'replace').mockResolvedValue(clinic);
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    await fireEvent.press(screen.getByRole('radio', { name: 'EUR' }));
    await fireEvent.press(screen.getByRole('button', { name: saveLabel() }));
    await waitFor(() => expect(replace.mock.calls[0]?.[0].defaultCurrency).toBe('EUR'));
  });

  it('shows the server’s field errors under the fields', async () => {
    jest.spyOn(api.clinic, 'replace').mockRejectedValue(new ValidationError('bad', { 'invoice.prefix': 'Prefix is taken' }));
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    await typeInto(t('clinic.invoicePrefix'), 'ZZ');
    await fireEvent.press(screen.getByRole('button', { name: saveLabel() }));
    expect(await screen.findByText('Prefix is taken')).toBeOnTheScreen();
  });

  it('shows a general failure in the save bar and keeps the edits', async () => {
    jest.spyOn(api.clinic, 'replace').mockRejectedValue(new NetworkError());
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    await typeInto(t('clinic.city'), 'Durrës');
    await fireEvent.press(screen.getByRole('button', { name: saveLabel() }));
    expect(await screen.findAllByText(new RegExp(t('clinic.saveFailed')))).toHaveLength(2); // save bar + toast
    expect(screen.getByLabelText(t('clinic.city')).props.value).toBe('Durrës');
  });

  it('lays out on a wide screen too', async () => {
    setWindowWidth(1280);
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    expect(screen.getByLabelText(t('clinic.phone'))).toBeOnTheScreen();
  });
});

describe('ClinicScreen working hours', () => {
  it('can be picked from a clock', async () => {
    jest.spyOn(api.clinic, 'get').mockResolvedValue(clinic);
    await renderWithProviders(<ClinicScreen />);
    await loaded();
    await fireEvent.press(screen.getByRole('button', { name: `${t('common.openClock')}: ${t('clinic.opensAt')}` }));
    await fireEvent.press(screen.getByRole('button', { name: '07' }));
    await fireEvent.press(screen.getByRole('button', { name: ':45' }));
    await fireEvent.press(screen.getByRole('button', { name: t('common.ok') }));
    expect(screen.getByDisplayValue('07:45')).toBeOnTheScreen();
  });
});
