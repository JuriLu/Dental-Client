import type { JSX, PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './app-text';

type FieldProps = PropsWithChildren<{
  label: string;
  required?: boolean;
  /** Shown under the control; replaced by `error` when there is one. */
  hint?: string;
  error?: string;
  /** Shown right after the label, e.g. a help button. */
  labelAccessory?: ReactNode;
}>;

/** Label above, hint or error below: the frame every form control sits in. */
export function Field({ label, required, hint, error, labelAccessory, children }: FieldProps): JSX.Element {
  return (
    <View style={styles.container}>
      <View style={styles.label}>
        <AppText variant="label" tone="secondary">
          {label}
          {required ? (
            <AppText variant="label" tone="danger">
              {' *'}
            </AppText>
          ) : null}
        </AppText>
        {labelAccessory}
      </View>
      {children}
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs + spacing.xxs },
  label: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + spacing.xxs },
});
