import type { JSX } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button, Card, InfoBanner, Screen } from '@/components';
import { colors } from '@/theme';

/** Centered spinner while a screen's data loads for the first time. */
export function LoadingScreen(): JSX.Element {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

type ErrorScreenProps = { title: string; message: string; retryLabel: string; onRetry: () => void };

/** A screen whose data could not be loaded, with a retry button. */
export function ErrorScreen({ title, message, retryLabel, onRetry }: ErrorScreenProps): JSX.Element {
  return (
    <Screen>
      <Card>
        <InfoBanner
          tone="danger"
          title={title}
          message={message}
          action={<Button title={retryLabel} variant="outline" size="sm" icon="refresh" onPress={onRetry} />}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
});
