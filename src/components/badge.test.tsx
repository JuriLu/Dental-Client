import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { Badge } from './badge';

describe('Badge', () => {
  it('renders its label', async () => {
    await render(<Badge label="Active" tone="success" />);
    expect(screen.getByText('Active')).toBeOnTheScreen();
  });
});
