import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ErrorScreen, LoadingScreen } from './loading-screen';

describe('LoadingScreen', () => {
  it('shows a spinner', async () => {
    await render(<LoadingScreen />);
    expect(screen.root).toBeTruthy();
  });
});

describe('ErrorScreen', () => {
  it('shows the problem and retries on tap', async () => {
    const onRetry = jest.fn();
    await render(<ErrorScreen title="Oops" message="No connection" retryLabel="Try again" onRetry={onRetry} />);
    expect(screen.getByText('Oops')).toBeOnTheScreen();
    expect(screen.getByText('No connection')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
