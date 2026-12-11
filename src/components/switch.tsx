import type { JSX } from 'react';
import { Platform, Switch, StyleSheet, View, type SwitchProps } from 'react-native';

import { colors, spacing } from '@/theme';

import { AppText } from './app-text';

/** react-native-web paints the 'on' thumb from its own prop (default teal); not in the RN types. */
const webThumb: object = Platform.OS === 'web' ? { activeThumbColor: colors.surface } : {};

type AppSwitchProps = Pick<SwitchProps, 'value' | 'onValueChange' | 'disabled' | 'accessibilityLabel'>;

/** The platform switch in brand colours (Material switch on Android, RNW switch on web). */
export function AppSwitch(props: AppSwitchProps): JSX.Element {
  return (
    <Switch
      trackColor={{ false: colors.borderStrong, true: colors.primary }}
      thumbColor={colors.surface}
      {...webThumb}
      {...props}
    />
  );
}

type SwitchFieldProps = {
  label: string;
  hint?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
};

/** A labelled on/off setting for forms. */
export function SwitchField({ label, hint, value, onValueChange, disabled }: SwitchFieldProps): JSX.Element {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <AppText variant="bodyStrong">{label}</AppText>
        {hint ? (
          <AppText variant="caption" tone="muted">
            {hint}
          </AppText>
        ) : null}
      </View>
      <AppSwitch value={value} onValueChange={onValueChange} disabled={disabled} accessibilityLabel={label} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1, gap: spacing.xxs },
});
