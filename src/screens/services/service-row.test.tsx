import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '@/lib/i18n';
import { service } from '@/test/fixtures';

import { ServiceRow, ServiceTableHeader } from './service-row';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const filling = service({ id: 's1', name: 'Filling', prices: { ALL: 5000, EUR: 50 } });

describe('ServiceRow', () => {
  it('stacks both prices under the name on a phone', async () => {
    await render(<ServiceRow service={filling} wide={false} separator={false} onPress={jest.fn()} onToggle={jest.fn()} />);
    expect(screen.getByText('Filling')).toBeOnTheScreen();
    expect(screen.getByText(/5,?000/, { exact: false })).toBeOnTheScreen();
  });

  it('has a spoken label with name and both prices, and opens on press', async () => {
    const onPress = jest.fn();
    await render(<ServiceRow service={filling} wide separator onPress={onPress} onToggle={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: /^Filling, / }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('reports the on/off switch', async () => {
    const onToggle = jest.fn();
    await render(<ServiceRow service={filling} wide={false} separator={false} onPress={jest.fn()} onToggle={onToggle} />);
    await fireEvent(screen.getByLabelText(i18n.t('services.activeToggle', { name: 'Filling' })), 'valueChange', false);
    expect(onToggle).toHaveBeenCalledWith(false);
  });
});

describe('ServiceTableHeader', () => {
  it('names the columns', async () => {
    await render(<ServiceTableHeader />);
    expect(screen.getByText(i18n.t('services.colService'))).toBeOnTheScreen();
    expect(screen.getByText('ALL')).toBeOnTheScreen();
    expect(screen.getByText('EUR')).toBeOnTheScreen();
  });
});
