import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { patient } from '@/test/fixtures';
import { t } from '@/test/i18n';

import { PatientRow, PatientStatusBadge, PatientTableHeader } from './patient-row';

describe('PatientRow', () => {
  it('is a card with code and phone on phones', async () => {
    const onPress = jest.fn();
    await render(<PatientRow patient={patient({ birthDate: null })} wide={false} onPress={onPress} />);
    expect(screen.getByText('P-0001 · +355 69 111 1111')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Ana Berisha, P-0001' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('fills the columns on wide screens, saying what is missing', async () => {
    await render(<PatientRow patient={patient({ birthDate: null, source: null })} wide onPress={jest.fn()} />);
    expect(screen.getAllByText(t('patients.notProvided'))).toHaveLength(2);
    expect(screen.getByText('+355 69 111 1111')).toBeOnTheScreen();
  });

  it('has matching column headers and a status badge', async () => {
    await render(
      <>
        <PatientTableHeader />
        <PatientStatusBadge status="inactive" />
      </>,
    );
    expect(screen.getByText(t('patients.colPatient'))).toBeOnTheScreen();
    expect(screen.getByText(t('patients.colSource'))).toBeOnTheScreen();
    expect(screen.getByText(t('common.inactive'))).toBeOnTheScreen();
  });
});
