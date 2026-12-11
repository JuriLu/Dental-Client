import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { Avatar } from './avatar';

describe('Avatar', () => {
  it.each([
    ['Ana Berisha', 'AB'],
    ['Dr. Juri Admin', 'JA'],
    ['dr Elira', 'E'],
    ['  mario   rossi  luigi ', 'MR'],
    ['Single', 'S'],
  ])('shows initials of "%s" as %s', async (name, expected) => {
    await render(<Avatar name={name} />);
    expect(screen.getByText(expected)).toBeOnTheScreen();
    expect(screen.getByLabelText(name)).toBeOnTheScreen();
  });

  it('shows the photo instead of initials when there is a photoUrl', async () => {
    await render(<Avatar name="Ana Berisha" photoUrl="https://example.test/a.png" />);
    expect(screen.queryByText('AB')).toBeNull();
    expect(screen.getByLabelText('Ana Berisha')).toBeOnTheScreen();
  });
});
