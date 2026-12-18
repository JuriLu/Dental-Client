import { describe, expect, it, jest } from '@jest/globals';
import { ImageManipulator } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { CameraPermissionError, pickImageAsDataUrl } from './pick-image';

type Asset = { uri: string; width: number; height: number };

function pick(asset: Asset | null): void {
  jest
    .spyOn(ImagePicker, 'launchImageLibraryAsync')
    .mockResolvedValue((asset ? { canceled: false, assets: [asset] } : { canceled: true, assets: null }) as never);
}

type Fakes = { resize: jest.Mock; release: jest.Mock; imageRelease: jest.Mock; save: jest.Mock };

function fakeManipulator(base64: string | undefined): Fakes {
  const resize = jest.fn();
  const release = jest.fn();
  const imageRelease = jest.fn();
  const save = jest.fn(async () => ({ base64 }));
  const context = { resize, release, renderAsync: async () => ({ saveAsync: save, release: imageRelease }) };
  jest.spyOn(ImageManipulator, 'manipulate').mockReturnValue(context as never);
  return { resize, release, imageRelease, save };
}

describe('pickImageAsDataUrl', () => {
  it('returns null when the user cancels', async () => {
    pick(null);
    await expect(pickImageAsDataUrl({ maxSize: 512 })).resolves.toBeNull();
  });

  it('scales a large image down and returns a JPEG data URL', async () => {
    pick({ uri: 'file://a.jpg', width: 2000, height: 1000 });
    const fakes = fakeManipulator('QUJD');
    await expect(pickImageAsDataUrl({ maxSize: 500 })).resolves.toBe('data:image/jpeg;base64,QUJD');
    expect(fakes.resize).toHaveBeenCalledWith({ width: 500, height: 250 });
    expect(fakes.release).toHaveBeenCalled();
    expect(fakes.imageRelease).toHaveBeenCalled();
  });

  it('compresses to JPEG by default and keeps PNG when asked (transparent logos)', async () => {
    pick({ uri: 'file://a.jpg', width: 100, height: 80 });
    const jpeg = fakeManipulator('QUJD');
    await pickImageAsDataUrl({ maxSize: 512 });
    expect(jpeg.save).toHaveBeenCalledWith({ base64: true, format: 'jpeg', compress: 0.8 });

    pick({ uri: 'file://a.png', width: 100, height: 80 });
    const png = fakeManipulator('QUJD');
    await expect(pickImageAsDataUrl({ maxSize: 512, format: 'png' })).resolves.toBe('data:image/png;base64,QUJD');
    expect(png.save).toHaveBeenCalledWith({ base64: true, format: 'png' });
  });

  it('does not upscale a small image', async () => {
    pick({ uri: 'file://a.jpg', width: 100, height: 80 });
    const fakes = fakeManipulator('QUJD');
    await pickImageAsDataUrl({ maxSize: 512 });
    expect(fakes.resize).not.toHaveBeenCalled();
  });

  it('takes a photo with the camera once permission is granted', async () => {
    jest.spyOn(ImagePicker, 'requestCameraPermissionsAsync').mockResolvedValue({ granted: true } as never);
    const camera = jest
      .spyOn(ImagePicker, 'launchCameraAsync')
      .mockResolvedValue({ canceled: false, assets: [{ uri: 'file://c.jpg', width: 100, height: 80 }] } as never);
    const library = jest.spyOn(ImagePicker, 'launchImageLibraryAsync');
    fakeManipulator('QUJD');
    await expect(pickImageAsDataUrl({ maxSize: 512, source: 'camera' })).resolves.toBe('data:image/jpeg;base64,QUJD');
    expect(camera).toHaveBeenCalled();
    expect(library).not.toHaveBeenCalled();
  });

  it('fails, without opening the camera, when permission is denied', async () => {
    jest.spyOn(ImagePicker, 'requestCameraPermissionsAsync').mockResolvedValue({ granted: false } as never);
    const camera = jest.spyOn(ImagePicker, 'launchCameraAsync');
    await expect(pickImageAsDataUrl({ maxSize: 512, source: 'camera' })).rejects.toBeInstanceOf(CameraPermissionError);
    expect(camera).not.toHaveBeenCalled();
  });

  it('fails, and still frees native memory, when encoding gives nothing', async () => {
    pick({ uri: 'file://a.jpg', width: 100, height: 80 });
    const fakes = fakeManipulator(undefined);
    await expect(pickImageAsDataUrl({ maxSize: 512 })).rejects.toThrow('could not be encoded');
    expect(fakes.release).toHaveBeenCalled();
    expect(fakes.imageRelease).toHaveBeenCalled();
  });
});
