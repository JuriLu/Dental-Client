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
  onOpen: (invoice: Invoice) => void;
};

/** A pro-forma with its duplicates folded away under it. */
export function InvoiceGroup({ group, wide, hidePatient = false, onOpen }: InvoiceGroupProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const { invoice, duplicates } = group;
  const count = duplicates.length;

  return (
    <View style={!wide && styles.stack}>
      <InvoiceRow
        invoice={invoice}
        wide={wide}
        hidePatient={hidePatient}
        onPress={() => onOpen(invoice)}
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
              onPress={() => onOpen(duplicate)}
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
