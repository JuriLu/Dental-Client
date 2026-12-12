import type { JSX, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useBreakpoint } from '@/hooks/use-breakpoint';
import { colors, layout, spacing } from '@/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { Icon, type IconName } from './icon';

export type SaveBarStatus = { tone: 'success' | 'danger' | 'muted'; message: string };

type SaveBarProps = {
  saveLabel: string;
  /** Icon on the main button; "check" by default, e.g. "arrow_forward" for a wizard's Next. */
  saveIcon?: IconName;
  onSave: () => void;
  saving: boolean;
  disabled?: boolean;
  /** One line left of the button: "Unsaved changes", "Saved", an error… */
  status?: SaveBarStatus | null;
  /** Extra actions left of Save (e.g. Delete). */
  secondary?: ReactNode;
  maxWidth?: number;
};

const statusIcon = { success: 'check_circle', danger: 'error', muted: 'edit' } as const;
const statusTone = { success: 'success', danger: 'danger', muted: 'muted' } as const;

/** Pinned footer for long forms (pass it to <Screen footer>), so Save is always one tap away. */
export function SaveBar({
  saveLabel,
  saveIcon = 'check',
  onSave,
  saving,
  disabled = false,
  status,
  secondary,
  maxWidth = layout.maxFormWidth,
}: SaveBarProps): JSX.Element {
  // Same padding as <Screen>, so the bar lines up with the form column above it.
  const { medium } = useBreakpoint();
  const padding = medium ? spacing.lg : spacing.md;
  return (
    <View style={[styles.bar, { paddingHorizontal: padding }]}>
      <View style={[styles.inner, { maxWidth: maxWidth - padding * 2 }]}>
        {secondary}
        <View style={styles.status} accessibilityLiveRegion="polite">
          {status ? (
            <>
              <Icon name={statusIcon[status.tone]} size={18} color={colors[status.tone === 'muted' ? 'textMuted' : status.tone]} />
              <AppText variant="caption" tone={statusTone[status.tone]} numberOfLines={2} style={styles.statusText}>
                {status.message}
              </AppText>
            </>
          ) : null}
        </View>
        <Button title={saveLabel} icon={saveIcon} loading={saving} disabled={disabled} onPress={onSave} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingVertical: spacing.sm,
  },
  inner: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: spacing.ms },
  status: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  statusText: { flexShrink: 1 },
});
