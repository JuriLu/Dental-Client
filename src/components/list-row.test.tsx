import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ListRow } from './list-row';

describe('ListRow', () => {
  it('shows title and subtitle and is pressable', async () => {
    const onPress = jest.fn();
    await render(<ListRow title="Clinic" subtitle="Profile" icon="home" onPress={onPress} />);
    expect(screen.getByText('Profile')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /Clinic/ }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is not a button without onPress', async () => {
    await render(<ListRow title="Info" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Info')).toBeOnTheScreen();
  });

  it('reports the selected state', async () => {
    await render(<ListRow title="English" selected onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: /English/ })).toBeSelected();
  });

  it('renders trailing content', async () => {
    await render(<ListRow title="Row" trailing={<ListRow title="Trailing" />} />);
    expect(screen.getByText('Trailing')).toBeOnTheScreen();
  });
});
