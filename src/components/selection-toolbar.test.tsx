import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { Selection } from '@/hooks/use-selection';
import { t } from '@/test/i18n';

import { SelectionToolbar } from './selection-toolbar';

const selection = (over: Partial<Selection> = {}): Selection => ({
  active: false,
  selected: [],
  has: () => false,
  toggle: jest.fn(),
  begin: jest.fn(),
  toggleMode: jest.fn(),
  exit: jest.fn(),
  ...over,
});

describe('SelectionToolbar', () => {
  it('turns selecting on, with no delete button until something is picked', async () => {
    const s = selection();
    await render(<SelectionToolbar selection={s} deleting={false} onDelete={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: t('common.select') }));
    expect(s.toggleMode).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: /^Delete/ })).toBeNull();
  });

  it('offers to cancel while selecting, and to delete what is picked', async () => {
    const onDelete = jest.fn();
    await render(<SelectionToolbar selection={selection({ active: true, selected: ['a', 'b'] })} deleting={false} onDelete={onDelete} />);
    expect(screen.getByRole('button', { name: t('common.cancel') })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: t('common.deleteSelected', { count: 2 }) }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});
