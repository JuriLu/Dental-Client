import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/** The user (or the phone's settings) refused access to the camera. */
export class CameraPermissionError extends Error {}

export type PickImageOptions = {
  /** Longest side of the saved image, in pixels. Keeps base64 payloads small. */
  maxSize: number;
  /** Crop ratio offered on Android (the web file dialog has no cropper). */
  aspect?: [number, number];
  /** `camera` takes a new photo (Android; asks for the camera permission). Default: the gallery / file dialog. */
  source?: 'library' | 'camera';
  /** `jpeg` (default) is far smaller, for photos. `png` keeps transparent backgrounds, for logos and signatures. */
  format?: 'jpeg' | 'png';
};

/** JPEG quality: visually fine for a patient photo at 400-512 px, a fraction of the PNG size. */
const JPEG_QUALITY = 0.8;

/**
 * Lets the user pick an image from the gallery (Android) or a file (web), or take one with the camera, scales it down and
 * returns it as a JPEG (default) or PNG data URL, ready to store in the API (`logoUrl`, `photoUrl`).
 * PNG is for logos and signatures, which can have a transparent background; JPEG is much smaller, for photos.
 * @returns the data URL, or `null` if the user cancelled.
 */
export async function pickImageAsDataUrl({
  maxSize,
  aspect,
  source = 'library',
  format = 'jpeg',
}: PickImageOptions): Promise<string | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', allowsEditing: true, aspect };
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new CameraPermissionError('Camera permission refused.');
  }
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  const scale = Math.min(1, maxSize / Math.max(asset.width, asset.height, 1));
  const context = ImageManipulator.manipulate(asset.uri);
  if (scale < 1) context.resize({ width: Math.round(asset.width * scale), height: Math.round(asset.height * scale) });
  const image = await context.renderAsync();
  try {
    const saved =
      format === 'png'
        ? await image.saveAsync({ base64: true, format: SaveFormat.PNG })
        : await image.saveAsync({ base64: true, format: SaveFormat.JPEG, compress: JPEG_QUALITY });
    if (!saved.base64) throw new Error('The image could not be encoded.');
    return `data:image/${format};base64,${saved.base64}`;
  } finally {
    // Native memory is not garbage-collected with the JS objects.
    context.release();
    image.release();
  }
}
