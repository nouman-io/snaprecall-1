import { addScreenshotRecord, getAllScreenshots } from '../db/db';
import type { CollectionSlug, ScreenshotRecord } from '../types/screenshot';

/**
 * Optional "Bring Your Own Cloud" Google Drive Sync (100% Frontend, Zero Backend Server)
 * - Uses Google Identity Services (GIS) OAuth2 token flow with minimal `drive.file` scope
 *   (SnapRecall can ONLY access files inside its own `SnapRecall Sync` folder).
 * - Syncs both the WebP image and its pre-computed OCR text + CLIP embedding JSON so
 *   a second device gets instant search without re-scanning!
 */

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const SYNC_FOLDER_NAME = 'SnapRecall Sync';
const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

export interface DriveSyncProgress {
  phase: 'idle' | 'connecting' | 'scanning' | 'uploading' | 'downloading' | 'done' | 'error';
  message: string;
  uploaded: number;
  downloaded: number;
  total: number;
}

interface DriveFileEntry {
  id: string;
  name: string;
  mimeType: string;
}

interface SyncedMetadataPayload {
  sha256: string;
  filename: string;
  capturedAt: number;
  width: number;
  height: number;
  fileSize: number;
  dhash: string;
  dominantColor: string;
  ocrText: string;
  collections: CollectionSlug[];
  isFavorite: 0 | 1;
  embedding?: number[];
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string; expires_in?: number }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => {
            requestAccessToken: (opts?: { prompt?: string }) => void;
          };
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

export function getGoogleClientId(): string {
  return ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? '').trim();
}

let gisLoadPromise: Promise<void> | null = null;

function loadGisScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve, reject) => {
    document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_URL}"]`)?.remove();

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Could not load Google Sign-In script (check internet connection).'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export async function requestGoogleDriveToken(prompt: '' | 'consent' = ''): Promise<{
  accessToken: string;
  expiresAt: number;
}> {
  const clientId = getGoogleClientId();
  if (!clientId) {
    throw new Error(
      'Google Drive Client ID not configured. Add VITE_GOOGLE_CLIENT_ID to .env.local or Vercel Environment Variables.'
    );
  }

  await loadGisScript();

  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google OAuth client unavailable in this browser.');
  }

  return new Promise((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Google Drive sign-in was cancelled.'));
          return;
        }
        const expiresInSec = typeof resp.expires_in === 'number' ? resp.expires_in : 3500;
        resolve({
          accessToken: resp.access_token,
          expiresAt: Date.now() + expiresInSec * 1000,
        });
      },
      error_callback: (err) => {
        reject(new Error(err.message || err.type || 'Google Drive popup was closed or blocked.'));
      },
    });

    tokenClient.requestAccessToken({ prompt });
  });
}

export function revokeGoogleDriveToken(accessToken: string): void {
  try {
    window.google?.accounts?.oauth2?.revoke?.(accessToken);
  } catch {
    // Ignore revoke errors
  }
}

async function driveFetch(accessToken: string, url: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google Drive API error (${res.status}): ${text.slice(0, 140)}`);
  }
  return res;
}

async function getOrCreateSyncFolder(accessToken: string): Promise<string> {
  const q = encodeURIComponent(
    `name = '${SYNC_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const listRes = await driveFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=5`
  );
  const listData = (await listRes.json()) as { files?: DriveFileEntry[] };
  if (listData.files && listData.files.length > 0) {
    return listData.files[0].id;
  }

  const createRes = await driveFetch(accessToken, 'https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: SYNC_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

async function listFolderFiles(accessToken: string, folderId: string): Promise<DriveFileEntry[]> {
  const all: DriveFileEntry[] = [];
  let pageToken = '';
  const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);

  do {
    const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=nextPageToken,files(id,name,mimeType)&pageSize=200${
      pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''
    }`;
    const res = await driveFetch(accessToken, url);
    const data = (await res.json()) as { files?: DriveFileEntry[]; nextPageToken?: string };
    if (data.files) all.push(...data.files);
    pageToken = data.nextPageToken ?? '';
  } while (pageToken);

  return all;
}

async function uploadMultipartFile(
  accessToken: string,
  folderId: string,
  name: string,
  mimeType: string,
  bodyBlob: Blob
): Promise<void> {
  const metadata = {
    name,
    parents: [folderId],
    mimeType,
  };
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', bodyBlob);

  await driveFetch(
    accessToken,
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
    {
      method: 'POST',
      body: form,
    }
  );
}

async function downloadFileBlob(accessToken: string, fileId: string): Promise<Blob> {
  const res = await driveFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`
  );
  return res.blob();
}

async function makeThumbFromBlob(displayBlob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(displayBlob);
  try {
    const scale = Math.min(1, 420 / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return displayBlob;
    ctx.drawImage(bitmap, 0, 0, w, h);
    return await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b ?? displayBlob), 'image/webp', 0.8);
    });
  } finally {
    bitmap.close();
  }
}

/**
 * Runs a full two-way sync between local IndexedDB and the user's own `SnapRecall Sync` Drive folder.
 */
export async function syncWithGoogleDrive(
  accessToken: string,
  onProgress?: (p: DriveSyncProgress) => void
): Promise<{ uploaded: number; downloaded: number }> {
  onProgress?.({
    phase: 'scanning',
    message: 'Checking your Google Drive "SnapRecall Sync" folder…',
    uploaded: 0,
    downloaded: 0,
    total: 0,
  });

  const folderId = await getOrCreateSyncFolder(accessToken);
  const [remoteFiles, localScreenshots] = await Promise.all([
    listFolderFiles(accessToken, folderId),
    getAllScreenshots(),
  ]);

  const remoteByName = new Map<string, DriveFileEntry>();
  for (const f of remoteFiles) {
    remoteByName.set(f.name, f);
  }

  const localBySha = new Map<string, ScreenshotRecord>();
  for (const s of localScreenshots) {
    localBySha.set(s.sha256, s);
  }

  // 1. Determine uploads (local screenshots not yet in Drive)
  const toUpload = localScreenshots.filter(
    (s) => !remoteByName.has(`${s.sha256}.json`) || !remoteByName.has(`${s.sha256}.webp`)
  );

  // 2. Determine downloads (remote screenshots not yet in local IndexedDB)
  const remoteJsonFiles = remoteFiles.filter((f) => f.name.endsWith('.json'));
  const toDownload = remoteJsonFiles.filter((f) => {
    const sha = f.name.slice(0, -5);
    return !localBySha.has(sha) && remoteByName.has(`${sha}.webp`);
  });

  const totalOps = toUpload.length + toDownload.length;
  let uploaded = 0;
  let downloaded = 0;

  // Upload missing local screenshots (metadata + WebP image)
  for (const item of toUpload) {
    onProgress?.({
      phase: 'uploading',
      message: `Backing up "${item.filename}" (${uploaded + 1}/${toUpload.length})…`,
      uploaded,
      downloaded,
      total: totalOps,
    });

    if (!remoteByName.has(`${item.sha256}.webp`)) {
      await uploadMultipartFile(
        accessToken,
        folderId,
        `${item.sha256}.webp`,
        item.displayBlob.type || 'image/webp',
        item.displayBlob
      );
    }

    if (!remoteByName.has(`${item.sha256}.json`)) {
      const payload: SyncedMetadataPayload = {
        sha256: item.sha256,
        filename: item.filename,
        capturedAt: item.capturedAt,
        width: item.width,
        height: item.height,
        fileSize: item.fileSize,
        dhash: item.dhash,
        dominantColor: item.dominantColor,
        ocrText: item.ocrText,
        collections: item.collections,
        isFavorite: item.isFavorite,
        embedding: item.embedding ? Array.from(item.embedding) : undefined,
      };
      await uploadMultipartFile(
        accessToken,
        folderId,
        `${item.sha256}.json`,
        'application/json',
        new Blob([JSON.stringify(payload)], { type: 'application/json' })
      );
    }

    uploaded++;
  }

  // Download missing remote screenshots straight into local IndexedDB
  for (const metaFile of toDownload) {
    const sha = metaFile.name.slice(0, -5);
    const imgFile = remoteByName.get(`${sha}.webp`);
    if (!imgFile) continue;

    onProgress?.({
      phase: 'downloading',
      message: `Restoring from Drive (${downloaded + 1}/${toDownload.length})…`,
      uploaded,
      downloaded,
      total: totalOps,
    });

    try {
      const [metaBlob, displayBlob] = await Promise.all([
        downloadFileBlob(accessToken, metaFile.id),
        downloadFileBlob(accessToken, imgFile.id),
      ]);
      const meta = JSON.parse(await metaBlob.text()) as SyncedMetadataPayload;
      const thumbBlob = await makeThumbFromBlob(displayBlob);

      const record: ScreenshotRecord = {
        id: crypto.randomUUID(),
        sha256: meta.sha256,
        filename: meta.filename,
        capturedAt: meta.capturedAt,
        width: meta.width,
        height: meta.height,
        fileSize: meta.fileSize,
        thumbBlob,
        displayBlob,
        dhash: meta.dhash,
        dominantColor: meta.dominantColor,
        ocrText: meta.ocrText ?? '',
        embedding: meta.embedding ? new Float32Array(meta.embedding) : undefined,
        collections: meta.collections ?? [],
        status: meta.embedding || meta.ocrText ? 'indexed' : 'pending',
        isFavorite: meta.isFavorite ?? 0,
      };

      await addScreenshotRecord(record);
      downloaded++;
    } catch {
      // Skip individual corrupted file without failing whole sync
    }
  }

  onProgress?.({
    phase: 'done',
    message:
      totalOps === 0
        ? 'Everything is already up to date with your Google Drive.'
        : `Synced! Backed up ${uploaded}, restored ${downloaded}.`,
    uploaded,
    downloaded,
    total: totalOps,
  });

  return { uploaded, downloaded };
}
