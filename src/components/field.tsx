import type { JSX, PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './app-text';

type FieldProps = PropsWithChildren<{
  label: string;
  required?: boolean;
  /** Shown under the control; replaced by `error` when there is one. */
  hint?: string;
  error?: string;
}>;

/** Label above, hint or error below: the frame every form control sits in. */
export function Field({ label, required, hint, error, children }: FieldProps): JSX.Element {
  return (
    <View style={styles.container}>
      <AppText variant="label" tone="secondary">
        {label}
        {required ? (
          <AppText variant="label" tone="danger">
            {' *'}
          </AppText>
        ) : null}
      </AppText>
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
});
