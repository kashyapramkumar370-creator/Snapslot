export const PROFILE_AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const allowedAvatarTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

export function getProfileAvatarFileError(file: Pick<File, 'type' | 'size'>): string | null {
  if (!allowedAvatarTypes.has(file.type.toLowerCase())) {
    return 'Choose a JPEG, PNG, WEBP, or AVIF image.';
  }
  if (file.size <= 0 || file.size > PROFILE_AVATAR_MAX_BYTES) {
    return 'Choose an image smaller than 5 MB.';
  }
  return null;
}

export async function prepareProfileAvatar(file: File): Promise<Blob> {
  const validationError = getProfileAvatarFileError(file);
  if (validationError) throw new Error(validationError);
  if (typeof createImageBitmap !== 'function') {
    throw new Error('This browser cannot edit the selected image. Try a JPEG or PNG photo.');
  }

  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const outputSize = 512;
    canvas.width = outputSize;
    canvas.height = outputSize;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not prepare the selected photo. Try another image.');

    const cropSize = Math.min(image.width, image.height);
    const sourceX = (image.width - cropSize) / 2;
    const sourceY = (image.height - cropSize) / 2;
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, outputSize, outputSize);
    context.drawImage(image, sourceX, sourceY, cropSize, cropSize, 0, 0, outputSize, outputSize);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        blob => blob ? resolve(blob) : reject(new Error('Could not encode the selected photo. Try another image.')),
        'image/jpeg',
        0.86,
      );
    });
  } finally {
    image.close();
  }
}

export function profileAvatarBlobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not save the selected photo on this device.'));
    reader.onload = () => typeof reader.result === 'string'
      ? resolve(reader.result)
      : reject(new Error('Could not save the selected photo on this device.'));
    reader.readAsDataURL(blob);
  });
}
