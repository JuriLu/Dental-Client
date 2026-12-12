import { useEffect, useState, useSyncExternalStore, type JSX } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { toast as defaultCenter, type Toast, type ToastCenter, type ToastTone } from '@/lib/toast/toast-center';
import { colors, radius, shadows, spacing, tones } from '@/theme';

import { AppText } from './app-text';
import { Icon, type IconName } from './icon';

const look: Record<ToastTone, { icon: IconName | null; fg: string; bg: string }> = {
  success: { icon: 'check_circle', ...tones.success },
  error: { icon: 'error', ...tones.danger },
  info: { icon: 'info', ...tones.info },
  loading: { icon: null, ...tones.primary },
};

type ToastHostProps = { center?: ToastCenter };

/** Draws the toasts above everything else, at the top of the screen. Mounted once, in the root layout. */
export function ToastHost({ center = defaultCenter }: ToastHostProps): JSX.Element | null {
  const toasts = useSyncExternalStore(
    (listener) => center.subscribe(listener),
    () => center.current,
    () => center.current,
  );
  const insets = useSafeAreaInsets();
  if (toasts.length === 0) return null;

  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + spacing.sm }]}>
      {toasts.map((item) => (
        <ToastView key={item.id} toast={item} onDismiss={() => center.dismiss(item.id)} />
      ))}
    </View>
  );
}

type ToastViewProps = { toast: Toast; onDismiss: () => void };

function ToastView({ toast: item, onDismiss }: ToastViewProps): JSX.Element {
  const { t } = useTranslation();
  const { icon, fg, bg } = look[item.tone];
  const [shown] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(shown, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [shown]);
  const slide = shown.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] });
  return (
    <Animated.View style={[styles.toast, { opacity: shown, transform: [{ translateY: slide }] }]}>
      <View
        accessible
        accessibilityRole={item.tone === 'error' ? 'alert' : 'text'}
        accessibilityLiveRegion={item.tone === 'error' ? 'assertive' : 'polite'}
        style={[styles.body, { borderLeftColor: fg }]}>
        <View style={[styles.iconTile, { backgroundColor: bg }]}>
          {icon ? <Icon name={icon} size={20} color={fg} /> : <ActivityIndicator size="small" color={fg} />}
        </View>
        <AppText variant="body" style={styles.message} numberOfLines={3}>
          {item.message}
        </AppText>
        {item.tone === 'loading' ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            hitSlop={spacing.sm}
            onPress={onDismiss}
            style={({ pressed }) => [styles.close, pressed && styles.closePressed]}>
            <Icon name="close" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    alignItems: Platform.OS === 'web' ? 'flex-end' : 'stretch',
    gap: spacing.sm,
    zIndex: 1000,
    elevation: 1000,
  },
  toast: { width: '100%', maxWidth: 420 },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    paddingVertical: spacing.ms,
    paddingLeft: spacing.ms,
    paddingRight: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderLeftWidth: 4,
    boxShadow: shadows.overlay,
  },
  iconTile: { width: 32, height: 32, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  message: { flex: 1 },
  close: { padding: spacing.xs, borderRadius: radius.full },
  closePressed: { backgroundColor: colors.surfaceMuted },
});
