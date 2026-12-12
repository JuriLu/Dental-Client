import { BlurView } from 'expo-blur';
import { useSyncExternalStore, type JSX, type RefObject } from 'react';
import { Pressable, StyleSheet, View, type ViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';

import { confirmStore } from '@/lib/confirm';
import { colors, radius, shadows, spacing } from '@/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { ConfirmLayer } from './confirm-layer';
import { Icon } from './icon';

type ConfirmHostProps = {
  /** The app content to blur (Android needs to be told; web and iOS blur whatever is behind). */
  blurTarget?: RefObject<ViewInstance | null>;
};

const cancel = (): void => confirmStore.answer(false);

/** Draws the question asked with `confirmAsync`. Mounted once, in the root layout. */
export function ConfirmHost({ blurTarget }: ConfirmHostProps): JSX.Element | null {
  const { t } = useTranslation();
  const request = useSyncExternalStore(confirmStore.subscribe, confirmStore.current, confirmStore.current);
  if (!request) return null;

  return (
    <ConfirmLayer onDismiss={cancel}>
      <View style={styles.center}>
        <BlurView
          style={StyleSheet.absoluteFill}
          intensity={30}
          tint="dark"
          // Below Android 12 this shows the dimmed backdrop only; blurring there is too slow.
          blurMethod="dimezisBlurViewSdk31Plus"
          {...(blurTarget ? { blurTarget } : {})}
        />
        <Pressable accessible={false} style={styles.backdrop} onPress={cancel} />
        <View style={styles.card} role="alertdialog" aria-label={request.message}>
          <View style={styles.iconTile}>
            <Icon name="error" size={28} color={colors.danger} />
          </View>
          <AppText variant="headline" align="center">
            {request.message}
          </AppText>
          <View style={styles.actions}>
            <Button title={t('common.cancel')} variant="outline" onPress={cancel} />
            <Button title={request.confirmLabel ?? 'OK'} variant="danger" onPress={() => confirmStore.answer(true)} />
          </View>
        </View>
      </View>
    </ConfirmLayer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  card: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    boxShadow: shadows.overlay,
  },
  iconTile: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.dangerSoft,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.ms },
});
