import { useState, type JSX } from 'react';
import { StyleSheet, View } from 'react-native';

import { GradientBackground } from '@/components';
import type { InvoiceGroupData } from '@/lib/invoices/group-duplicates';
import { spacing } from '@/theme';
import type { Invoice } from '@/types/api';

import { InvoiceRow } from './invoice-row';

type InvoiceGroupProps = {
  group: InvoiceGroupData;
  wide: boolean;
  hidePatient?: boolean;
  /** Given while selecting: tells whether a pro-forma is picked. */
  isSelected?: (invoice: Invoice) => boolean;
  onOpen: (invoice: Invoice) => void;
  /** Press and hold on a row. */
  onLongPress?: (invoice: Invoice) => void;
};

/** A pro-forma with its duplicates folded away under it. */
export function InvoiceGroup({ group, wide, hidePatient = false, isSelected, onOpen, onLongPress }: InvoiceGroupProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const { invoice, duplicates } = group;
  const count = duplicates.length;

  return (
    <View style={!wide && styles.stack}>
      <InvoiceRow
        invoice={invoice}
        wide={wide}
        hidePatient={hidePatient}
        selection={isSelected ? { selected: isSelected(invoice) } : undefined}
        onPress={() => onOpen(invoice)}
        onLongPress={onLongPress ? () => onLongPress(invoice) : undefined}
        expander={count > 0 ? { open, count, onToggle: () => setOpen((value) => !value) } : undefined}
      />
      {open && count > 0 ? (
        <GradientBackground variant="duplicates" style={[styles.duplicates, !wide && styles.duplicatesCard]}>
          {duplicates.map((duplicate) => (
            <InvoiceRow
              key={duplicate.id}
              invoice={duplicate}
              wide={wide}
              hidePatient={hidePatient}
              compact
              selection={isSelected ? { selected: isSelected(duplicate) } : undefined}
              onPress={() => onOpen(duplicate)}
              onLongPress={onLongPress ? () => onLongPress(duplicate) : undefined}
            />
          ))}
        </GradientBackground>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.xs },
  duplicates: { gap: spacing.xxs },
  duplicatesCard: { marginLeft: spacing.md, borderRadius: spacing.md, overflow: 'hidden' },
});
