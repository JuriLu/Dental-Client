import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Field } from './field';

describe('Field', () => {
  it('renders label, children and the required marker', async () => {
    await render(
      <Field label="Name" required>
        <Text>control</Text>
      </Field>,
    );
    expect(screen.getByText('control')).toBeOnTheScreen();
    expect(screen.getByText(/Name/)).toBeOnTheScreen();
    expect(screen.getByText('*', { exact: false })).toBeOnTheScreen();
  });

  it('shows the hint when there is no error', async () => {
    await render(
      <Field label="Name" hint="As on the ID">
        <Text>control</Text>
      </Field>,
    );
    expect(screen.getByText('As on the ID')).toBeOnTheScreen();
  });

  it('replaces the hint with the error', async () => {
    await render(
      <Field label="Name" hint="As on the ID" error="Required">
        <Text>control</Text>
      </Field>,
    );
    expect(screen.getByText('Required')).toBeOnTheScreen();
    expect(screen.queryByText('As on the ID')).toBeNull();
  });
});
