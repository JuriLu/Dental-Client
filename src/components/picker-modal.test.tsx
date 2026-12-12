import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { t } from '@/test/i18n';

import { PickerModal } from './picker-modal';

describe('PickerModal', () => {
  it('shows its content with a close button', async () => {
    const onClose = jest.fn();
    await render(
      <PickerModal visible onClose={onClose}>
        <Text>inside</Text>
      </PickerModal>,
    );
    expect(screen.getByText('inside')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: t('common.close') }));
    expect(onClose).toHaveBeenCalled();
  });

  it('shows nothing while hidden', async () => {
    await render(
      <PickerModal visible={false} onClose={jest.fn()}>
        <Text>inside</Text>
      </PickerModal>,
    );
    expect(screen.queryByText('inside')).toBeNull();
  });
});
