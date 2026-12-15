import { Image } from 'expo-image';
import { useState, type JSX } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CameraPermissionError, pickImageAsDataUrl } from '@/lib/media/pick-image';
import { toast } from '@/lib/toast/toast-center';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './app-text';
import { Button } from './button';
import { Icon, type IconName } from './icon';

type ImageFieldProps = {
  /** Data URL or http(s) URL; `null` when empty. */
  value: string | null;
  onChange: (value: string | null) => void;
  emptyLabel: string;
  chooseLabel: string;
  changeLabel: string;
  errorLabel: string;
  /** Adds a "take photo" button (shown on Android only; the web has no camera step). */
  cameraLabel?: string;
  hint?: string;
  icon?: IconName;
  /** Longest side of the stored image in pixels. */
  maxSize?: number;
  /** Crop ratio offered on Android; `null` = free crop (e.g. a signature). Square by default. */
  aspect?: [number, number] | null;
  /** `png` keeps transparency (logo, signature); the default `jpeg` is much smaller (patient photo). */
  format?: 'jpeg' | 'png';
};

/** Preview + choose/change/remove for one image (clinic logo, dentist signature, patient photo). */
export function ImageField({
  value,
  onChange,
  emptyLabel,
  chooseLabel,
  changeLabel,
  errorLabel,
  cameraLabel,
  hint,
  icon = 'image',
  maxSize = 512,
  aspect = [1, 1],
  format,
}: ImageFieldProps): JSX.Element {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<'library' | 'camera' | null>(null);
  const [failed, setFailed] = useState(false);

  async function choose(source: 'library' | 'camera'): Promise<void> {
    setBusy(source);
    setFailed(false);
    try {
      const picked = await pickImageAsDataUrl({ maxSize, aspect: aspect ?? undefined, source, format });
      if (picked) onChange(picked);
    } catch (error) {
      console.warn('Picking an image failed', error);
      if (error instanceof CameraPermissionError) toast.error(t('common.cameraDenied'));
      else setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={styles.row}>
      <View style={styles.preview}>
        {value ? (
          <Image source={{ uri: value }} style={styles.image} contentFit="contain" accessibilityIgnoresInvertColors />
        ) : (
          <Icon name={icon} size={32} color={colors.textMuted} />
        )}
      </View>
      <View style={styles.body}>
        {!value ? (
          <AppText variant="bodyStrong" tone="secondary">
            {emptyLabel}
          </AppText>
        ) : null}
        {hint ? (
          <AppText variant="caption" tone="muted">
            {hint}
          </AppText>
        ) : null}
        <View style={styles.actions}>
          <Button
            title={value ? changeLabel : chooseLabel}
            icon="upload"
            variant="secondary"
            size="sm"
            loading={busy === 'library'}
            disabled={busy === 'camera'}
            onPress={() => void choose('library')}
          />
          {cameraLabel && Platform.OS !== 'web' ? (
            <Button
              title={cameraLabel}
              icon="photo_camera"
              variant="secondary"
              size="sm"
              loading={busy === 'camera'}
              disabled={busy === 'library'}
              onPress={() => void choose('camera')}
            />
          ) : null}
          {value ? (
            <Button title={t('common.remove')} icon="delete" variant="ghost" size="sm" onPress={() => onChange(null)} />
          ) : null}
        </View>
        {failed ? (
          <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
            {errorLabel}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const PREVIEW = 96;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  preview: {
    width: PREVIEW,
    height: PREVIEW,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceMuted,
  },
  image: { width: PREVIEW - spacing.sm * 2, height: PREVIEW - spacing.sm * 2 },
  body: { flex: 1, gap: spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
