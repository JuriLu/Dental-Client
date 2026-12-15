import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet, View } from 'react-native';

import { setWindowWidth } from '@/test/render';

import { CardGrid } from './card-grid';

describe('CardGrid', () => {
  it.each([
    [320, '100%'],
    [390, '50%'],
    [1440, '25%'],
  ])('at %i wide gives each card %s', async (width, share) => {
    setWindowWidth(width);
    await render(
      <CardGrid>
        <View testID="card" />
      </CardGrid>,
    );
    expect(StyleSheet.flatten(screen.getByTestId('card').parent?.props.style)).toMatchObject({ width: share });
  });
});
