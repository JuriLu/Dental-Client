import { describe, expect, it } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { confirmAsync } from '@/lib/confirm';
import { t } from '@/test/i18n';

import { ConfirmHost } from './confirm-host';

async function ask(): Promise<{ answer: Promise<boolean> }> {
  await render(<ConfirmHost />);
  let answer!: Promise<boolean>;
  await act(async () => {
    answer = confirmAsync('Delete Ana?', 'Delete');
  });
  return { answer };
}

describe('ConfirmHost', () => {
  it('shows the question and confirms', async () => {
    const { answer } = await ask();
    expect(screen.getByText('Delete Ana?')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    await expect(answer).resolves.toBe(true);
    expect(screen.queryByText('Delete Ana?')).toBeNull();
  });

  it('cancels', async () => {
    const { answer } = await ask();
    await fireEvent.press(screen.getByRole('button', { name: t('common.cancel') }));
    await expect(answer).resolves.toBe(false);
  });
});
