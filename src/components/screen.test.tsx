import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Screen } from './screen';

describe('Screen', () => {
  it('renders header, content and footer', async () => {
    await render(
      <Screen header={<Text>hero</Text>} footer={<Text>save bar</Text>}>
        <Text>content</Text>
      </Screen>,
    );
    expect(screen.getByText('hero')).toBeOnTheScreen();
    expect(screen.getByText('content')).toBeOnTheScreen();
    expect(screen.getByText('save bar')).toBeOnTheScreen();
  });

  it('wires pull-to-refresh only when onRefresh is given', async () => {
    const { rerender } = await render(
      <Screen>
        <Text>content</Text>
      </Screen>,
    );
    expect(screen.root?.props.refreshControl).toBeUndefined();
    await rerender(
      <Screen onRefresh={jest.fn()} refreshing={false}>
        <Text>content</Text>
      </Screen>,
    );
    expect(screen.root?.props.refreshControl).toBeDefined();
  });
});
