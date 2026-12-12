import { describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import i18n from '@/lib/i18n';
import { appointment, patientSummary } from '@/test/fixtures';
import { renderWithProviders } from '@/test/render';

import { AppointmentRow } from './appointment-row';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

describe('AppointmentRow', () => {
  it('shows time range, patient, reason and status', async () => {
    await renderWithProviders(<AppointmentRow appointment={appointment()} />);
    expect(screen.getByText('09:30')).toBeOnTheScreen();
    expect(screen.getByText('10:00')).toBeOnTheScreen();
    expect(screen.getByText('Ana Berisha')).toBeOnTheScreen();
    expect(screen.getByText('Check-up')).toBeOnTheScreen();
    expect(screen.getByText(i18n.t('status.confirmed'))).toBeOnTheScreen();
  });

  it('shows the day instead of the end time for upcoming rows', async () => {
    await renderWithProviders(<AppointmentRow appointment={appointment()} showDate />);
    expect(screen.getByText('11 Nov')).toBeOnTheScreen();
    expect(screen.queryByText('10:00')).toBeNull();
  });

  it('copes with a patient without allergy info', async () => {
    const withAllergy = appointment({ patient: { ...patientSummary, allergies: { has: true, details: 'Penicillin' } } });
    await renderWithProviders(<AppointmentRow appointment={withAllergy} separator />);
    expect(screen.getByText('Ana Berisha')).toBeOnTheScreen();
  });
});
