import { MAX_UPLOAD_BYTES, PHOTO_TYPES } from './validation';

const MAX_SIDE = 1600;

/** Shrinks a phone photo in the browser, so it uploads quickly and stays under the size limit. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return (await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85))) ?? file;
  } catch {
    return file;
  }
}

export class UploadError extends Error {
  /** False when the same file would only be refused again. */
  retryable: boolean;
  constructor(message: string, retryable = true) {
    super(message);
    this.retryable = retryable;
  }
}

/** Uploads one dish photo. XMLHttpRequest because fetch cannot report upload progress. */
export async function uploadPhoto(file: File, dishId: number, onProgress: (percent: number) => void, signal: AbortSignal) {
  if (!PHOTO_TYPES.includes(file.type)) throw new UploadError('Choose a JPEG, PNG or WebP photo.', false);
  const photo = await shrink(file);
  if (photo.size > MAX_UPLOAD_BYTES) throw new UploadError('That photo is over 4 MB. Choose a smaller one.', false);

  return new Promise<{ mediaRef: string; url: string }>((resolve, reject) => {
    const body = new FormData();
    body.append('dishId', String(dishId));
    body.append('file', photo, 'photo');
    const request = new XMLHttpRequest();
    request.open('POST', '/api/review-media');
    request.responseType = 'json';
    request.timeout = 60_000;
    request.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    request.onload = () => {
      if (request.status === 201 && request.response) resolve(request.response);
      else reject(new UploadError(request.response?.error ?? 'The photo didn’t upload.', ![400, 413].includes(request.status)));
    };
    request.onerror = request.ontimeout = () => reject(new UploadError('The photo didn’t upload. Check your connection.'));
    if (signal.aborted) return;
    signal.addEventListener('abort', () => request.abort());
    request.send(body);
  });
}
