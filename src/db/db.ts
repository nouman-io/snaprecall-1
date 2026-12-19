import Dexie, { type EntityTable } from 'dexie';
import type { CollectionSlug, IndexingStatus, ScreenshotRecord } from '../types/screenshot';

/**
 * TRACK 4 — Local Database (IndexedDB via Dexie)
 * Stores compressed WebP blobs, OCR text, 512-d CLIP embeddings, hashes & collections locally.
 * Zero cloud storage — 100% on-device.
 */
export class SnapRecallDB extends Dexie {
  screenshots!: EntityTable<ScreenshotRecord, 'id'>;

  constructor() {
    super('SnapRecallDB');
    this.version(1).stores({
      screenshots: 'id, &sha256, filename, capturedAt, dhash, status, isFavorite, *collections',
    });
  }
}

export const db = new SnapRecallDB();

export async function getScreenshotBySha256(sha256: string): Promise<ScreenshotRecord | undefined> {
  return db.screenshots.where('sha256').equals(sha256).first();
}

export async function addScreenshotRecord(record: ScreenshotRecord): Promise<string> {
  return db.screenshots.add(record);
}

export async function updateIndexedScreenshot(
  id: string,
  payload: {
    ocrText: string;
    embedding?: Float32Array;
    collections: CollectionSlug[];
    status?: IndexingStatus;
  }
): Promise<void> {
  await db.screenshots.update(id, {
    ocrText: payload.ocrText,
    embedding: payload.embedding,
    collections: payload.collections,
    status: payload.status ?? 'indexed',
    indexedAt: Date.now(),
  });
}

export async function markScreenshotFailed(id: string): Promise<void> {
  await db.screenshots.update(id, {
    status: 'failed',
    indexedAt: Date.now(),
  });
}

export async function getAllScreenshots(): Promise<ScreenshotRecord[]> {
  return db.screenshots.orderBy('capturedAt').reverse().toArray();
}

export async function getPendingScreenshots(): Promise<ScreenshotRecord[]> {
  return db.screenshots.where('status').equals('pending').toArray();
}

export async function toggleFavorite(id: string): Promise<0 | 1> {
  const existing = await db.screenshots.get(id);
  if (!existing) return 0;
  const nextValue: 0 | 1 = existing.isFavorite === 1 ? 0 : 1;
  await db.screenshots.update(id, { isFavorite: nextValue });
  return nextValue;
}

export async function deleteScreenshotsByIds(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await db.screenshots.bulkDelete(ids);
}
