import type { JSX, ReactNode } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, radius, spacing } from '@/theme';

import { Button } from './button';

type PickerModalProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /** For content that brings its own buttons. */
  hideClose?: boolean;
};

/** The centred card that date and time pickers open in. */
export function PickerModal({ visible, onClose, children, hideClose = false }: PickerModalProps): JSX.Element {
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {children}
          {hideClose ? null : <Button title={t('common.close')} variant="ghost" onPress={onClose} />}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.md, backgroundColor: 'rgba(20, 10, 60, 0.45)' },
  card: { width: '100%', maxWidth: 360, gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface },
});
