/**
 * Client-Side Image Processing Utility
 * 
 * Compresses and resizes mobile camera captures and gallery uploads
 * using an offscreen HTML5 Canvas. Prevents multi-megabyte raw photos
 * from overloading mobile networks or storage while maintaining crisp clarity.
 */

const DEFAULT_OPTIONS = {
  maxWidth: 1000,
  maxHeight: 1000,
  quality: 0.85,
  mimeType: 'image/jpeg'
};

/**
 * Validates whether a file is an accepted image format.
 * @param {File|Blob} file
 * @returns {boolean}
 */
export function isValidImageFile(file) {
  if (!file || !file.type) return false;
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  return validTypes.includes(file.type.toLowerCase());
}

/**
 * Reads a File into a Data URL.
 * @param {File|Blob} file
 * @returns {Promise<string>}
 */
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (err) => reject(new Error('Failed to read image file: ' + err.message));
    reader.readAsDataURL(file);
  });
}

/**
 * Resizes and compresses an image File or Data URL to optimized dimensions and quality.
 * @param {File|string} fileOrDataUrl
 * @param {object} options
 * @returns {Promise<{ dataUrl: string, blob: Blob, width: number, height: number, sizeBytes: number }>}
 */
export async function compressAndResizeImage(fileOrDataUrl, options = {}) {
  const opt = { ...DEFAULT_OPTIONS, ...options };

  let src = '';
  if (typeof fileOrDataUrl === 'string') {
    src = fileOrDataUrl;
  } else if (fileOrDataUrl instanceof Blob || fileOrDataUrl instanceof File) {
    if (!isValidImageFile(fileOrDataUrl)) {
      throw new Error('Please select a valid image file (JPEG, PNG, or WEBP).');
    }
    src = await readFileAsDataUrl(fileOrDataUrl);
  } else {
    throw new Error('Invalid image source provided.');
  }

  // Load image element
  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to process image data. File may be corrupted.'));
    image.src = src;
  });

  let { width, height } = img;
  const { maxWidth, maxHeight, quality, mimeType } = opt;

  // Compute scaled dimensions preserving aspect ratio
  if (width > maxWidth || height > maxHeight) {
    const ratio = Math.min(maxWidth / width, maxHeight / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  // Create canvas and render scaled image
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  // Convert canvas to Data URL
  const dataUrl = canvas.toDataURL(mimeType, quality);

  // Convert canvas to Blob
  const blob = await new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), mimeType, quality);
  });

  return {
    dataUrl,
    blob,
    width,
    height,
    sizeBytes: blob ? blob.size : Math.round(dataUrl.length * 0.75)
  };
}
