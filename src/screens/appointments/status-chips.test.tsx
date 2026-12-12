import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/test/i18n';
import { APPOINTMENT_STATUSES } from '@/types/api';

import { StatusChips } from './status-chips';

describe('StatusChips', () => {
  it('offers every status and marks the current one', async () => {
    await render(<StatusChips label="Status" value="confirmed" onChange={jest.fn()} />);
    expect(screen.getAllByRole('radio')).toHaveLength(APPOINTMENT_STATUSES.length);
    expect(screen.getByRole('radio', { name: t('status.confirmed') })).toBeChecked();
  });

  it('reports a new status, not a tap on the current one', async () => {
    const onChange = jest.fn();
    await render(<StatusChips label="Status" value="confirmed" pending="completed" onChange={onChange} />);
    await fireEvent.press(screen.getByRole('radio', { name: t('status.confirmed') }));
    expect(onChange).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('radio', { name: t('status.completed') }));
    expect(onChange).toHaveBeenCalledWith('completed');
  });
});
