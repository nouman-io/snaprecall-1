/**
 * TRACK 2 — Image Preprocessing Utilities (100% On-Device Canvas & Web Crypto)
 * - SHA-256 exact hash
 * - 64-bit dHash perceptual hash (9x8 grayscale comparison)
 * - Dominant color swatch extraction
 * - WebP thumbnailer (420px thumb + 1440px display)
 * - 5ms Dark-Mode Auto-Invert & Contrast Canvas for high-accuracy OCR on dark terminals/UI
 */

export async function computeSha256(file: Blob): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/webp', quality = 0.84): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode canvas blob'));
      },
      type,
      quality
    );
  });
}

/**
 * Computes a 64-bit difference hash (dHash) as a 16-character hex string.
 * Resistant to minor re-compression, small clock changes, and slight scaling.
 */
export function computeDHash(bitmap: ImageBitmap): string {
  const canvas = createCanvas(9, 8);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '0000000000000000';

  ctx.drawImage(bitmap, 0, 0, 9, 8);
  const { data } = ctx.getImageData(0, 0, 9, 8);

  const gray = new Float32Array(72);
  for (let i = 0; i < 72; i++) {
    const idx = i * 4;
    gray[i] = data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114;
  }

  let hex = '';
  let nibble = 0;
  let bitCount = 0;

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const left = gray[y * 9 + x];
      const right = gray[y * 9 + x + 1];
      nibble = (nibble << 1) | (left > right ? 1 : 0);
      bitCount++;
      if (bitCount === 4) {
        hex += nibble.toString(16);
        nibble = 0;
        bitCount = 0;
      }
    }
  }

  return hex;
}

/**
 * Extracts a representative dominant hex color swatch from an 8x8 downscaled sample.
 */
export function extractDominantColor(bitmap: ImageBitmap): string {
  const canvas = createCanvas(8, 8);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '#18181b';

  ctx.drawImage(bitmap, 0, 0, 8, 8);
  const { data } = ctx.getImageData(0, 0, 8, 8);

  let r = 0;
  let g = 0;
  let b = 0;
  const pixels = 64;

  for (let i = 0; i < data.length; i += 4) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }

  const toHex = (v: number) => Math.round(v / pixels).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Generates compressed WebP thumbnail (~420px) and Lightbox display (~1440px) blobs.
 */
export async function generateWebPBlobs(bitmap: ImageBitmap): Promise<{
  width: number;
  height: number;
  thumbBlob: Blob;
  displayBlob: Blob;
}> {
  const width = bitmap.width;
  const height = bitmap.height;

  const renderScaled = async (maxDim: number, quality: number): Promise<Blob> => {
    const scale = Math.min(1, maxDim / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));
    const canvas = createCanvas(targetW, targetH);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    return canvasToBlob(canvas, 'image/webp', quality);
  };

  const [thumbBlob, displayBlob] = await Promise.all([
    renderScaled(420, 0.8),
    renderScaled(1600, 0.88),
  ]);

  return { width, height, thumbBlob, displayBlob };
}

/**
 * Full Top-to-Bottom OCR Preprocessor (100% On-Device Canvas) — benchmark-tuned.
 *
 * 1. Upscale tiny text up to 2x (target ~1280px wide, 1.8MP cap) for fast Tesseract WASM speed.
 * 2. Grayscale only — NO contrast stretching / binarization (Tesseract's own Otsu does it better).
 * 3. Invert only genuinely dark horizontal bands (< 110 avg luminance).
 * 4. Mild unsharp mask only when upscaled (scale > 1.05) to recover edges without wasting CPU on native-res images.
 */
export async function preprocessForOcr(bitmap: ImageBitmap): Promise<Blob> {
  const TARGET_WIDTH = 1280;
  const MAX_SCALE = 2;
  const MAX_PIXELS = 1_800_000;

  const pixelScale = Math.sqrt(MAX_PIXELS / Math.max(1, bitmap.width * bitmap.height));
  const scale = Math.min(
    Math.min(MAX_SCALE, Math.max(1, TARGET_WIDTH / Math.max(1, bitmap.width))),
    pixelScale
  );

  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Step 1: Grayscale
  const gray = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    gray[p] = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0;
  }

  // Step 2: Invert dark horizontal bands only (light-on-dark -> dark-on-light)
  const BAND = 32;
  for (let y0 = 0; y0 < h; y0 += BAND) {
    const y1 = Math.min(h, y0 + BAND);
    let sum = 0;
    let n = 0;
    for (let y = y0; y < y1; y += 2) {
      const row = y * w;
      for (let x = 0; x < w; x += 2) {
        sum += gray[row + x];
        n++;
      }
    }
    if (sum / Math.max(1, n) < 110) {
      for (let p = y0 * w, end = y1 * w; p < end; p++) gray[p] = 255 - gray[p];
    }
  }

  // Step 3: Mild unsharp mask only when upscaled; otherwise copy grayscale directly
  if (scale > 1.05) {
    const AMOUNT = 0.8;
    for (let y = 0; y < h; y++) {
      const rowUp = (y > 0 ? y - 1 : y) * w;
      const row = y * w;
      const rowDn = (y < h - 1 ? y + 1 : y) * w;
      for (let x = 0; x < w; x++) {
        const xL = x > 0 ? x - 1 : x;
        const xR = x < w - 1 ? x + 1 : x;
        const blur =
          (gray[rowUp + xL] +
            gray[rowUp + x] +
            gray[rowUp + xR] +
            gray[row + xL] +
            gray[row + x] +
            gray[row + xR] +
            gray[rowDn + xL] +
            gray[rowDn + x] +
            gray[rowDn + xR]) /
          9;
        const v = gray[row + x];
        let out = (v + AMOUNT * (v - blur) + 0.5) | 0;
        if (out < 0) out = 0;
        else if (out > 255) out = 255;
        const idx = (row + x) * 4;
        data[idx] = out;
        data[idx + 1] = out;
        data[idx + 2] = out;
      }
    }
  } else {
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const out = gray[p];
      data[i] = out;
      data[i + 1] = out;
      data[i + 2] = out;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvasToBlob(canvas, 'image/jpeg', 0.92);
}

export interface PreprocessedScreenshot {
  sha256: string;
  dhash: string;
  dominantColor: string;
  width: number;
  height: number;
  thumbBlob: Blob;
  displayBlob: Blob;
}

export async function preprocessImageFile(
  file: File,
  precomputedSha256?: string
): Promise<PreprocessedScreenshot> {
  const [sha256, bitmap] = await Promise.all([
    precomputedSha256 ? Promise.resolve(precomputedSha256) : computeSha256(file),
    createImageBitmap(file),
  ]);
  try {
    const dhash = computeDHash(bitmap);
    const dominantColor = extractDominantColor(bitmap);
    const { width, height, thumbBlob, displayBlob } = await generateWebPBlobs(bitmap);

    return {
      sha256,
      dhash,
      dominantColor,
      width,
      height,
      thumbBlob,
      displayBlob,
    };
  } finally {
    bitmap.close();
  }
}
