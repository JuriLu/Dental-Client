import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ToastCenter } from '@/lib/toast/toast-center';
import { t } from '@/test/i18n';

import { ToastHost } from './toast-host';

describe('ToastHost', () => {
  it('draws nothing without toasts', async () => {
    await render(<ToastHost center={new ToastCenter()} />);
    expect(screen.toJSON()).toBeNull();
  });

  it('shows toasts as they come, errors as alerts', async () => {
    const center = new ToastCenter();
    await render(<ToastHost center={center} />);
    await act(async () => {
      center.success('Saved');
      center.error('Failed');
    });
    expect(screen.getByText('Saved')).toBeOnTheScreen();
    expect(screen.getByRole('alert')).toHaveTextContent('Failed');
  });

  it('closes a toast from its button, but not a loading one', async () => {
    jest.useFakeTimers();
    const center = new ToastCenter();
    await render(<ToastHost center={center} />);
    await act(async () => {
      center.info('Hello');
      center.loading('Saving…');
    });
    expect(screen.getAllByRole('button', { name: t('common.close') })).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: t('common.close') }));
    expect(screen.queryByText('Hello')).toBeNull();
    expect(screen.getByText('Saving…')).toBeOnTheScreen();
    center.clear();
    jest.useRealTimers();
  });
});
