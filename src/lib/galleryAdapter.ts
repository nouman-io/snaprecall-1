import { Capacitor, registerPlugin } from '@capacitor/core';
import type { GalleryImageInput } from '../types/screenshot';

interface NativeScannedItem {
  filename: string;
  mimeType: string;
  capturedAt: number;
  base64: string;
}

export interface GalleryBucket {
  name: string;
  count: number;
}

interface ScreenshotsScannerPluginApi {
  listGalleryBuckets(): Promise<{ buckets: GalleryBucket[] }>;
  scanScreenshots(options?: {
    mode?: 'screenshots' | 'all';
    buckets?: string[];
    limit?: number;
    offset?: number;
  }): Promise<{ items: NativeScannedItem[]; count: number; hasMore?: boolean }>;
  listenWithMic(): Promise<void>;
  stopMic(): Promise<void>;
  shareImage(options: {
    base64: string;
    filename: string;
    mimeType: string;
    target: ShareTarget;
  }): Promise<{ shared: boolean; matchedPackage?: string }>;
  deleteGalleryImages(options: { filenames: string[] }): Promise<{ deleted: boolean }>;
  addListener(
    eventName: 'voiceResult',
    cb: (data: { text?: string; isFinal?: boolean }) => void
  ): Promise<{ remove: () => Promise<void> }>;
  addListener(
    eventName: 'voiceEnd',
    cb: (data: { error?: string }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const ScreenshotsScanner = registerPlugin<ScreenshotsScannerPluginApi>('ScreenshotsScanner');

export async function startAndroidVoice(
  onResult: (text: string, isFinal: boolean) => void,
  onEnd: () => void
): Promise<() => void> {
  if (!isNativeAndroidApp()) return () => {};
  const sub1 = await ScreenshotsScanner.addListener('voiceResult', (ev) => {
    if (ev?.text) onResult(ev.text, Boolean(ev.isFinal));
  });
  const sub2 = await ScreenshotsScanner.addListener('voiceEnd', () => {
    onEnd();
  });

  try {
    await ScreenshotsScanner.listenWithMic();
  } catch (err) {
    await sub1.remove();
    await sub2.remove();
    throw err;
  }

  return () => {
    void ScreenshotsScanner.stopMic();
    void sub1.remove();
    void sub2.remove();
  };
}

export function isNativeAndroidApp(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

function base64ToFile(base64: string, filename: string, mimeType: string, lastModified: number): File {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], filename, { type: mimeType || 'image/png', lastModified });
}

export async function listAndroidGalleryBuckets(): Promise<GalleryBucket[]> {
  if (!isNativeAndroidApp()) return [];
  const res = await ScreenshotsScanner.listGalleryBuckets();
  return res?.buckets ?? [];
}

/**
 * Native Android APK Gallery Scanner (supports folder selection & chunked pagination):
 * Requests Android READ_MEDIA_IMAGES permission and reads selected folders in chunks.
 */
export async function scanAndroidScreenshots(
  mode: 'screenshots' | 'all' = 'screenshots',
  limit = 40,
  offset = 0,
  buckets?: string[]
): Promise<{ items: GalleryImageInput[]; hasMore: boolean }> {
  if (!isNativeAndroidApp()) return { items: [], hasMore: false };
  const res = await ScreenshotsScanner.scanScreenshots({ mode, limit, offset, buckets });
  const raw = res?.items ?? [];
  const items = raw.map((item) => {
    const file = base64ToFile(item.base64, item.filename, item.mimeType, item.capturedAt);
    return {
      file,
      sourceName: item.filename,
      capturedAt: item.capturedAt || Date.now(),
    };
  });
  return { items, hasMore: Boolean(res?.hasMore) };
}

/**
 * TRACK 2 — Modular Gallery Adapter (Zero Cloud Upload!)
 * v1: Universal Photo Picker (iOS/Android/Desktop), Desktop Folder Picker & Drag-and-Drop.
 * v2 Expansion Hooks:
 *   - Chrome showDirectoryPicker() for zero-copy desktop folder sync
 *   - Capacitor Android READ_MEDIA_IMAGES native gallery sync
 */

const IMAGE_MIME_REGEX = /^image\/(png|jpeg|jpg|webp|bmp|gif)$/i;
const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|bmp|gif)$/i;

function isSupportedImage(file: File): boolean {
  return IMAGE_MIME_REGEX.test(file.type) || IMAGE_EXT_REGEX.test(file.name);
}

function filesToInputs(files: FileList | File[]): GalleryImageInput[] {
  const list = Array.from(files).filter(isSupportedImage);
  return list.map((file) => ({
    file,
    sourceName: file.webkitRelativePath || file.name,
    capturedAt: file.lastModified || Date.now(),
  }));
}

function openHiddenFileInput(options: { multiple?: boolean; directory?: boolean }): Promise<GalleryImageInput[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,image/*';
    input.multiple = options.multiple ?? true;

    if (options.directory) {
      input.setAttribute('webkitdirectory', '');
      input.setAttribute('directory', '');
    }

    let settled = false;
    const finish = (items: GalleryImageInput[]) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(items);
    };

    input.onchange = () => {
      finish(input.files ? filesToInputs(input.files) : []);
    };

    input.oncancel = () => finish([]);
    input.style.display = 'none';
    document.body.appendChild(input);
    input.click();
  });
}

/**
 * Universal native photo gallery picker — works on Android, iPhone, Windows & Mac.
 */
export async function pickPhotosFromDevice(): Promise<GalleryImageInput[]> {
  return openHiddenFileInput({ multiple: true, directory: false });
}

/**
 * Desktop folder picker — imports all screenshots inside a chosen folder locally.
 */
export async function pickFolderFromDesktop(): Promise<GalleryImageInput[]> {
  return openHiddenFileInput({ multiple: true, directory: true });
}

export type ShareTarget =
  | 'system'
  | 'whatsapp'
  | 'facebook'
  | 'instagram'
  | 'twitter'
  | 'chatgpt'
  | 'claude'
  | 'gemini';

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read image'));
    reader.readAsDataURL(blob);
  });
}

export async function shareAndroidImage(
  blob: Blob,
  filename: string,
  target: ShareTarget = 'system'
): Promise<boolean> {
  if (!isNativeAndroidApp()) return false;
  const base64 = await blobToBase64(blob);
  const res = await ScreenshotsScanner.shareImage({
    base64,
    filename: filename || 'SnapRecall.jpg',
    mimeType: blob.type || 'image/jpeg',
    target,
  });
  return Boolean(res?.shared);
}

export async function deleteAndroidGalleryImages(filenames: string[]): Promise<boolean> {
  if (!isNativeAndroidApp() || filenames.length === 0) return false;
  try {
    const res = await ScreenshotsScanner.deleteGalleryImages({ filenames });
    return Boolean(res?.deleted);
  } catch {
    return false;
  }
}

/**
 * Extracts valid image files from browser Drag-and-Drop events.
 */
export function extractImagesFromDrop(dataTransfer: DataTransfer): GalleryImageInput[] {
  if (!dataTransfer.files || dataTransfer.files.length === 0) return [];
  return filesToInputs(dataTransfer.files);
}
