import { Alert } from 'react-native';

import i18n from '@/lib/i18n';

/** Native confirmation dialog for consequential actions (sign out, delete). */
export function confirmAsync(message: string, confirmLabel?: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(message, undefined, [
      { text: i18n.t('common.cancel'), style: 'cancel', onPress: () => resolve(false) },
      { text: confirmLabel ?? 'OK', style: 'destructive', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}
