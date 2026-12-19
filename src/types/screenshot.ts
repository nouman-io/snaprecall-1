/**
 * SHARED DATA CONTRACTS — LOCKED FOR ALL 7 TRACKS
 * Do not break existing fields without coordinating with the team!
 */

export type CollectionSlug =
  | 'ui-design'
  | 'receipts-payments'
  | 'code-errors'
  | 'events-deadlines'
  | 'chats-social'
  | 'notes-docs';

export type IndexingStatus = 'pending' | 'indexed' | 'failed';

export type SearchMode = 'hybrid' | 'visual' | 'text';

export interface ScreenshotRecord {
  id: string;
  sha256: string;
  filename: string;
  capturedAt: number; // Unix ms (file.lastModified)
  indexedAt?: number;
  width: number;
  height: number;
  fileSize: number;
  thumbBlob: Blob; // WebP ~400px for fast timeline grid
  displayBlob: Blob; // WebP ~1440px for crisp lightbox
  dhash: string; // 64-bit hex perceptual hash
  dominantColor: string; // Hex color swatch
  ocrText: string;
  embedding?: Float32Array; // 512-d L2-normalized CLIP vector
  collections: CollectionSlug[];
  status: IndexingStatus;
  isFavorite: 0 | 1;
}

export interface SearchResult {
  screenshot: ScreenshotRecord;
  score: number;
  visualScore: number; // 0..1 cosine similarity
  ocrScore: number; // normalized BM25/fuzzy score
  matchReason: 'hybrid' | 'visual' | 'ocr';
  ocrSnippet?: string;
}

export interface DuplicateCluster {
  id: string;
  matchType: 'exact' | 'perceptual' | 'semantic';
  similarity: number; // 0..1
  recommendedKeepId: string;
  members: ScreenshotRecord[];
}

export interface GalleryImageInput {
  file: File;
  sourceName: string;
  capturedAt: number;
}

export interface AIModelProgress {
  stage: 'idle' | 'loading-ocr' | 'loading-clip' | 'ready' | 'error';
  clipProgress: number; // 0..100
  ocrReady: boolean;
  device: 'webgpu' | 'wasm' | 'unknown';
  errorMessage?: string;
}
