import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { textTones, type } from '@/theme';

import { AppText } from './app-text';

describe('AppText', () => {
  it('uses the body variant and default tone unless told otherwise', async () => {
    await render(<AppText>hello</AppText>);
    const style = StyleSheet.flatten(screen.getByText('hello').props.style);
    expect(style.fontSize).toBe(type.body.fontSize);
    expect(style.color).toBe(textTones.default);
  });

  it('applies variant, tone, alignment and extra style', async () => {
    await render(
      <AppText variant="title" tone="danger" align="center" style={{ opacity: 0.5 }}>
        hello
      </AppText>,
    );
    const style = StyleSheet.flatten(screen.getByText('hello').props.style);
    expect(style.fontSize).toBe(type.title.fontSize);
    expect(style.color).toBe(textTones.danger);
    expect(style.textAlign).toBe('center');
    expect(style.opacity).toBe(0.5);
  });
});
