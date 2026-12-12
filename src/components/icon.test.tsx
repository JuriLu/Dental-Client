import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { SymbolView } from 'expo-symbols';

import { colors } from '@/theme';

import { Icon } from './icon';

jest.mock('expo-symbols', () => ({ SymbolView: jest.fn(() => null) }));

const drawn = (): Record<string, unknown> => jest.mocked(SymbolView).mock.calls.at(-1)?.[0] as unknown as Record<string, unknown>; // only the props are inspected

describe('Icon', () => {
  it('draws the Material symbol at its size, in the text colour, hidden from screen readers', async () => {
    await render(<Icon name="add" />);
    expect(drawn()).toMatchObject({
      name: { android: 'add', web: 'add' },
      size: 22,
      tintColor: colors.text,
      accessibilityElementsHidden: true,
    });
  });

  it('takes another size and colour', async () => {
    await render(<Icon name="close" size={30} color="red" />);
    expect(drawn()).toMatchObject({ size: 30, tintColor: 'red' });
  });
});
