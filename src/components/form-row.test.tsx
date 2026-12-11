import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { setWindowWidth } from '@/test/render';

import { FormRow } from './form-row';

describe('FormRow', () => {
  it.each([390, 1100])('renders all fields at width %i, skipping empty children', async (width) => {
    setWindowWidth(width);
    await render(
      <FormRow>
        <Text>first</Text>
        {null}
        <Text>second</Text>
      </FormRow>,
    );
    expect(screen.getByText('first')).toBeOnTheScreen();
    expect(screen.getByText('second')).toBeOnTheScreen();
  });
});
