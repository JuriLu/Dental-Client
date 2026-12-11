import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Card, SectionCard } from './card';

describe('Card', () => {
  it('renders children', async () => {
    await render(
      <Card>
        <Text>inside</Text>
      </Card>,
    );
    expect(screen.getByText('inside')).toBeOnTheScreen();
  });
});

describe('SectionCard', () => {
  it('renders a header with title, subtitle, action and children', async () => {
    await render(
      <SectionCard title="Clinic" subtitle="Basics" icon="home" action={<Text>Edit</Text>}>
        <Text>body</Text>
      </SectionCard>,
    );
    expect(screen.getByRole('header', { name: 'Clinic' })).toBeOnTheScreen();
    expect(screen.getByText('Basics')).toBeOnTheScreen();
    expect(screen.getByText('Edit')).toBeOnTheScreen();
    expect(screen.getByText('body')).toBeOnTheScreen();
  });
});
