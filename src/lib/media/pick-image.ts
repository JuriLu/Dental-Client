import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type PickImageOptions = {
  /** Longest side of the saved image, in pixels. Keeps base64 payloads small. */
  maxSize: number;
  /** Crop ratio offered on Android (the web file dialog has no cropper). */
  aspect?: [number, number];
};

/**
 * Lets the user pick an image from the gallery (Android) or a file (web), scales it down and
 * returns it as a PNG data URL, ready to store in the API (`logoUrl`, later `photoUrl`).
 * PNG keeps transparent logo backgrounds.
 * @returns the data URL, or `null` if the user cancelled.
 */
export async function pickImageAsDataUrl({ maxSize, aspect }: PickImageOptions): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', allowsEditing: true, aspect });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  const scale = Math.min(1, maxSize / Math.max(asset.width, asset.height, 1));
  const context = ImageManipulator.manipulate(asset.uri);
  if (scale < 1) context.resize({ width: Math.round(asset.width * scale), height: Math.round(asset.height * scale) });
  const image = await context.renderAsync();
  try {
    const saved = await image.saveAsync({ base64: true, format: SaveFormat.PNG });
    if (!saved.base64) throw new Error('The image could not be encoded.');
    return `data:image/png;base64,${saved.base64}`;
  } finally {
    // Native memory is not garbage-collected with the JS objects.
    context.release();
    image.release();
  }
}
