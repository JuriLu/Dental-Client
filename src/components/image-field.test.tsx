import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import * as pickImage from '@/lib/media/pick-image';
import { toast } from '@/lib/toast/toast-center';

import { ImageField } from './image-field';

const labels = { emptyLabel: 'No logo', chooseLabel: 'Choose', changeLabel: 'Change', errorLabel: 'Bad image' };

describe('ImageField', () => {
  it('offers to choose when empty and stores the picked image', async () => {
    const onChange = jest.fn();
    jest.spyOn(pickImage, 'pickImageAsDataUrl').mockResolvedValue('data:image/png;base64,AAAA');
    await render(<ImageField value={null} onChange={onChange} {...labels} />);
    expect(screen.getByText('No logo')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Choose' }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('data:image/png;base64,AAAA'));
  });

  it('offers a camera button only when given a label, and takes the photo from the camera', async () => {
    const onChange = jest.fn();
    const pick = jest.spyOn(pickImage, 'pickImageAsDataUrl').mockResolvedValue('data:image/png;base64,BBBB');
    await render(<ImageField value={null} onChange={onChange} {...labels} cameraLabel="Take photo" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Take photo' }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('data:image/png;base64,BBBB'));
    expect(pick).toHaveBeenCalledWith(expect.objectContaining({ source: 'camera' }));
  });

  it('has no camera button without a camera label', async () => {
    await render(<ImageField value={null} onChange={jest.fn()} {...labels} />);
    expect(screen.queryByRole('button', { name: 'Take photo' })).toBeNull();
  });

  it('leaves the value alone when the picker is cancelled', async () => {
    const onChange = jest.fn();
    jest.spyOn(pickImage, 'pickImageAsDataUrl').mockResolvedValue(null);
    await render(<ImageField value={null} onChange={onChange} {...labels} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Choose' }));
    await waitFor(() => expect(pickImage.pickImageAsDataUrl).toHaveBeenCalled());
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows the error when picking fails', async () => {
    jest.spyOn(pickImage, 'pickImageAsDataUrl').mockRejectedValue(new Error('x'));
    await render(<ImageField value={null} onChange={jest.fn()} {...labels} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Choose' }));
    expect(await screen.findByText('Bad image')).toBeOnTheScreen();
  });

  it('says so when the camera permission is refused', async () => {
    const error = jest.spyOn(toast, 'error');
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(pickImage, 'pickImageAsDataUrl').mockRejectedValue(new pickImage.CameraPermissionError('no'));
    await render(<ImageField value={null} onChange={jest.fn()} {...labels} cameraLabel="Take photo" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Take photo' }));
    await waitFor(() => expect(error).toHaveBeenCalled());
    expect(screen.queryByText('Bad image')).toBeNull();
  });

  it('offers change and remove when there is an image', async () => {
    const onChange = jest.fn();
    await render(<ImageField value="data:image/png;base64,AAAA" onChange={onChange} {...labels} />);
    expect(screen.queryByText('No logo')).toBeNull();
    expect(screen.getByRole('button', { name: 'Change' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
