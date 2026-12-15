import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import type { Selection } from '@/hooks/use-selection';

import { Button } from './button';

type SelectionToolbarProps = {
  selection: Selection;
  /** A delete is running. */
  deleting: boolean;
  onDelete: () => void;
};

/**
 * The two buttons of a selectable list: one that turns selecting on (and off again), and, once something is picked,
 * the delete button with how many it will delete. Placed next to the list's other actions.
 */
export function SelectionToolbar({ selection, deleting, onDelete }: SelectionToolbarProps): JSX.Element {
  const { t } = useTranslation();
  const count = selection.selected.length;
  return (
    <>
      <Button
        title={selection.active ? t('common.cancel') : t('common.select')}
        iconOnly
        icon={selection.active ? 'close' : 'checklist'}
        selected={selection.active}
        disabled={deleting}
        accessibilityHint={t('common.selectHint')}
        onPress={selection.toggleMode}
      />
      {count > 0 ? (
        <Button title={t('common.deleteSelected', { count })} icon="delete" variant="danger" iconOnly loading={deleting} onPress={onDelete} />
      ) : null}
    </>
  );
}
