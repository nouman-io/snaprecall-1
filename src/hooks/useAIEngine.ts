import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addScreenshotRecord,
  db,
  getAllScreenshots,
  getPendingScreenshots,
  getScreenshotBySha256,
  markScreenshotFailed,
  updateIndexedScreenshot,
} from '../db/db';
import { isHdScanConfigured, runGeminiHdOcr } from '../lib/geminiOcr';
import { computeSha256, preprocessForOcr, preprocessImageFile } from '../lib/imagePreprocess';
import { classifyScreenshot } from '../lib/intelligence';
import type {
  AIModelProgress,
  CollectionSlug,
  GalleryImageInput,
  ScreenshotRecord,
} from '../types/screenshot';

export interface IndexingProgress {
  active: boolean;
  completed: number;
  total: number;
  currentId: string;
  currentFilename: string;
}

interface PendingJob {
  id: string;
  filename: string;
  mode?: 'full' | 'clip-only';
}

interface WorkerIndexResult {
  ocrText: string;
  embedding?: Float32Array;
  collections: CollectionSlug[];
  needsClip: boolean;
}

interface WorkerIndexPayload {
  type: 'INDEX_IMAGE';
  id: string;
  imageBlob?: Blob;
  ocrBlob?: Blob;
  skipOcr?: boolean;
  skipClip?: boolean;
  existingOcrText?: string;
}

function mergeCollections(a: CollectionSlug[], b: CollectionSlug[]): CollectionSlug[] {
  const merged: CollectionSlug[] = [];
  for (const slug of [...a, ...b]) {
    if (!merged.includes(slug)) merged.push(slug);
    if (merged.length >= 2) break;
  }
  return merged;
}

/**
 * TRACK 3 — React Hook Managing the On-Device AI Web Worker & Serial Indexing Queue
 * Processes screenshots strictly 1-by-1 so mobile RAM stays safe and UI stays 60 FPS.
 */
const HD_OCR_PREF_KEY = 'snaprecall_hd_ocr_enabled';

export function useAIEngine() {
  const [hdOcrEnabled, setHdOcrEnabledState] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(HD_OCR_PREF_KEY) === '1';
    } catch {
      return false;
    }
  });
  const hdOcrRef = useRef(hdOcrEnabled);
  hdOcrRef.current = hdOcrEnabled;

  const setHdOcrEnabled = useCallback((enabled: boolean) => {
    setHdOcrEnabledState(enabled);
    hdOcrRef.current = enabled;
    try {
      window.localStorage.setItem(HD_OCR_PREF_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const workerRef = useRef<Worker | null>(null);
  const queueRef = useRef<PendingJob[]>([]);
  const activeJobIdRef = useRef<string | null>(null);
  const activeJobModeRef = useRef<'full' | 'clip-only' | null>(null);
  const processingRef = useRef(false);
  const resumedPendingRef = useRef(false);
  const clipBackfillDoneRef = useRef(false);
  const clipBackfillIdsRef = useRef<Set<string>>(new Set());
  const textResolversRef = useRef<Map<string, (vec: Float32Array | null) => void>>(new Map());
  const indexResolversRef = useRef<
    Map<
      string,
      {
        resolve: (data: WorkerIndexResult) => void;
        reject: (err: Error) => void;
      }
    >
  >(new Map());

  const [modelProgress, setModelProgress] = useState<AIModelProgress>({
    stage: 'idle',
    clipProgress: 0,
    ocrReady: false,
    device: 'unknown',
  });
  const modelStageRef = useRef(modelProgress.stage);
  modelStageRef.current = modelProgress.stage;

  const [indexing, setIndexing] = useState<IndexingProgress>({
    active: false,
    completed: 0,
    total: 0,
    currentId: '',
    currentFilename: '',
  });

  const flushPendingResolvers = useCallback((reason: string) => {
    for (const resolve of textResolversRef.current.values()) {
      resolve(null);
    }
    textResolversRef.current.clear();

    for (const pending of indexResolversRef.current.values()) {
      pending.reject(new Error(reason));
    }
    indexResolversRef.current.clear();
  }, []);

  const ensureWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;

    const worker = new Worker(new URL('../workers/ai.worker.ts', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg?.type) return;

      if (msg.type === 'MODEL_PROGRESS') {
        setModelProgress(msg.payload as AIModelProgress);
      } else if (msg.type === 'ENCODE_TEXT_RESULT') {
        const resolver = textResolversRef.current.get(msg.requestId);
        if (resolver) {
          textResolversRef.current.delete(msg.requestId);
          resolver(msg.embedding ?? null);
        }
      } else if (msg.type === 'INDEX_IMAGE_RESULT') {
        const pending = indexResolversRef.current.get(msg.id);
        if (pending) {
          indexResolversRef.current.delete(msg.id);
          pending.resolve({
            ocrText: msg.ocrText ?? '',
            embedding: msg.embedding,
            collections: msg.collections ?? [],
            needsClip: Boolean(msg.needsClip),
          });
        }
      } else if (msg.type === 'INDEX_IMAGE_ERROR') {
        const pending = indexResolversRef.current.get(msg.id);
        if (pending) {
          indexResolversRef.current.delete(msg.id);
          pending.reject(new Error(msg.error || 'Indexing error'));
        }
      }
    };

    worker.onerror = (event) => {
      const message = event.message || 'AI worker crashed';
      queueRef.current.length = 0;
      flushPendingResolvers(message);
      worker.terminate();
      workerRef.current = null;
      setModelProgress((prev) => ({
        ...prev,
        stage: 'error',
        errorMessage: message,
      }));
    };

    workerRef.current = worker;
    return worker;
  }, [flushPendingResolvers]);

  useEffect(() => {
    return () => {
      flushPendingResolvers('AI worker terminated');
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [flushPendingResolvers]);

  const runWorkerIndex = useCallback(
    (payload: WorkerIndexPayload): Promise<WorkerIndexResult> => {
      const worker = ensureWorker();
      return new Promise((resolve, reject) => {
        indexResolversRef.current.set(payload.id, { resolve, reject });
        worker.postMessage(payload);
      });
    },
    [ensureWorker]
  );

  const buildOcrBlob = useCallback(async (displayBlob: Blob): Promise<Blob> => {
    const bitmap = await createImageBitmap(displayBlob);
    try {
      return await preprocessForOcr(bitmap);
    } finally {
      bitmap.close();
    }
  }, []);

  const drainQueue = useCallback(async () => {
    if (processingRef.current) return;
    processingRef.current = true;

    try {
      while (queueRef.current.length > 0) {
        const job = queueRef.current.shift()!;
        activeJobIdRef.current = job.id;
        activeJobModeRef.current = job.mode ?? 'full';

        const record = await db.screenshots.get(job.id);
        if (!record) {
          activeJobIdRef.current = null;
          activeJobModeRef.current = null;
          setIndexing((prev) => ({ ...prev, completed: prev.completed + 1 }));
          continue;
        }

        setIndexing((prev) => ({
          ...prev,
          active: true,
          currentId: record.id,
          currentFilename: record.filename,
        }));

        let needsClipBackfill = false;

        try {
          if (job.mode === 'clip-only') {
            if (!record.embedding || record.embedding.length === 0) {
              const result = await runWorkerIndex({
                type: 'INDEX_IMAGE',
                id: record.id,
                imageBlob: record.thumbBlob,
                skipOcr: true,
                existingOcrText: record.ocrText,
              });
              if (result.embedding) {
                await updateIndexedScreenshot(record.id, {
                  ocrText: record.ocrText,
                  embedding: result.embedding,
                  collections: result.collections,
                  status: 'indexed',
                });
              }
            }
          } else {
            const useHd = hdOcrRef.current && isHdScanConfigured();

            if (useHd) {
              // Run CLIP on thumbBlob and Gemini HD OCR on displayBlob in parallel; skip Tesseract unless HD fails
              const [clipRes, hdText] = await Promise.all([
                runWorkerIndex({
                  type: 'INDEX_IMAGE',
                  id: record.id,
                  imageBlob: record.thumbBlob,
                  skipOcr: true,
                }),
                runGeminiHdOcr(record.displayBlob).catch(() => ''),
              ]);

              let finalOcrText = hdText;
              let collections = clipRes.collections;

              if (finalOcrText) {
                const ocrCols = classifyScreenshot(undefined, finalOcrText);
                collections = mergeCollections(clipRes.collections, ocrCols);
              } else {
                const ocrBlob = await buildOcrBlob(record.displayBlob);
                const fallback = await runWorkerIndex({
                  type: 'INDEX_IMAGE',
                  id: record.id,
                  ocrBlob,
                  skipClip: true,
                });
                finalOcrText = fallback.ocrText;
                collections = mergeCollections(clipRes.collections, fallback.collections);
              }

              needsClipBackfill = clipRes.needsClip;

              await updateIndexedScreenshot(record.id, {
                ocrText: finalOcrText,
                embedding: clipRes.embedding,
                collections,
                status: 'indexed',
              });
            } else {
              const ocrBlob = await buildOcrBlob(record.displayBlob);
              const result = await runWorkerIndex({
                type: 'INDEX_IMAGE',
                id: record.id,
                imageBlob: record.thumbBlob,
                ocrBlob,
              });

              needsClipBackfill = result.needsClip;

              await updateIndexedScreenshot(record.id, {
                ocrText: result.ocrText,
                embedding: result.embedding,
                collections: result.collections,
                status: 'indexed',
              });
            }
          }
        } catch {
          if (job.mode !== 'clip-only') {
            await markScreenshotFailed(record.id);
          }
        } finally {
          activeJobIdRef.current = null;
          activeJobModeRef.current = null;
        }

        let extraTotal = 0;
        if (needsClipBackfill) {
          if (modelStageRef.current === 'ready') {
            const alreadyQueued = queueRef.current.some((q) => q.id === record.id);
            if (!alreadyQueued) {
              queueRef.current.push({ id: record.id, filename: record.filename, mode: 'clip-only' });
              extraTotal = 1;
            }
          } else {
            clipBackfillIdsRef.current.add(record.id);
          }
        }

        setIndexing((prev) => ({
          ...prev,
          completed: prev.completed + 1,
          total: prev.total + extraTotal,
        }));
      }
    } finally {
      activeJobIdRef.current = null;
      activeJobModeRef.current = null;
      processingRef.current = false;
      setIndexing((prev) => ({
        ...prev,
        active: false,
        currentId: '',
        currentFilename: '',
      }));
    }
  }, [buildOcrBlob, runWorkerIndex]);

  const enqueueJobs = useCallback(
    (jobs: PendingJob[], priority = false): number => {
      const queuedById = new Map<string, PendingJob>();
      for (const existing of queueRef.current) {
        queuedById.set(existing.id, existing);
      }

      const unique: PendingJob[] = [];
      for (const job of jobs) {
        if (
          job.id === activeJobIdRef.current &&
          (activeJobModeRef.current !== 'clip-only' || job.mode === 'clip-only')
        ) {
          continue;
        }
        const existing = queuedById.get(job.id);
        if (existing) {
          // Upgrade queued clip-only job to full if user requests reindex
          if (existing.mode === 'clip-only' && job.mode !== 'clip-only') {
            existing.mode = job.mode;
          }
          continue;
        }
        queuedById.set(job.id, job);
        unique.push(job);
      }
      if (unique.length === 0) return 0;

      if (priority) {
        queueRef.current.unshift(...unique);
      } else {
        queueRef.current.push(...unique);
      }

      setIndexing((prev) => ({
        active: true,
        completed: prev.active ? prev.completed : 0,
        total: (prev.active ? prev.total : 0) + unique.length,
        currentId: prev.active ? prev.currentId : unique[0].id,
        currentFilename: prev.active ? prev.currentFilename : unique[0].filename,
      }));
      void drainQueue();
      return unique.length;
    },
    [drainQueue]
  );

  // Backfill CLIP embeddings once CLIP finishes booting for screenshots indexed during OCR-first phase
  useEffect(() => {
    if (modelProgress.stage !== 'ready') return;

    const pendingClipIds = Array.from(clipBackfillIdsRef.current);
    clipBackfillIdsRef.current.clear();

    const shouldScanDb = !clipBackfillDoneRef.current;
    clipBackfillDoneRef.current = true;

    void (async () => {
      const jobs: PendingJob[] = [];
      const seen = new Set<string>();

      if (pendingClipIds.length > 0) {
        const records = await db.screenshots.bulkGet(pendingClipIds);
        for (const rec of records) {
          if (rec && (!rec.embedding || rec.embedding.length === 0) && !seen.has(rec.id)) {
            seen.add(rec.id);
            jobs.push({ id: rec.id, filename: rec.filename, mode: 'clip-only' });
          }
        }
      }

      if (shouldScanDb) {
        const missingClip = await db.screenshots
          .filter((s) => s.status === 'indexed' && (!s.embedding || s.embedding.length === 0))
          .toArray();
        for (const rec of missingClip) {
          if (!seen.has(rec.id)) {
            seen.add(rec.id);
            jobs.push({ id: rec.id, filename: rec.filename, mode: 'clip-only' });
          }
        }
      }

      if (jobs.length > 0) {
        enqueueJobs(jobs);
      }
    })();
  }, [enqueueJobs, modelProgress.stage]);

  const initModels = useCallback(() => {
    const worker = ensureWorker();
    worker.postMessage({ type: 'INIT_MODELS' });

    if (!resumedPendingRef.current) {
      resumedPendingRef.current = true;
      void getPendingScreenshots().then((pending) => {
        if (pending.length > 0) {
          enqueueJobs(
            pending.map((item) => ({ id: item.id, filename: item.filename }))
          );
        }
      });
    }
  }, [enqueueJobs, ensureWorker]);

  /**
   * Ingests selected/dropped/demo images:
   * 1. Deduplicates by SHA-256 before decoding, then preprocesses
   * 2. Immediately writes preview thumbnail to IndexedDB & enqueues 1-by-1 worker indexing right away
   */
  const ingestFiles = useCallback(
    async (inputs: GalleryImageInput[]): Promise<{ added: number; skipped: number }> => {
      if (inputs.length === 0) return { added: 0, skipped: 0 };

      initModels();

      let added = 0;
      let skipped = 0;
      const seenShas = new Set<string>();

      for (const item of inputs) {
        try {
          const sha256 = await computeSha256(item.file);
          if (seenShas.has(sha256) || (await getScreenshotBySha256(sha256))) {
            skipped++;
            continue;
          }
          seenShas.add(sha256);

          const pre = await preprocessImageFile(item.file, sha256);
          const id = crypto.randomUUID();
          const record: ScreenshotRecord = {
            id,
            sha256: pre.sha256,
            filename: item.file.name,
            capturedAt: item.capturedAt,
            width: pre.width,
            height: pre.height,
            fileSize: item.file.size,
            thumbBlob: pre.thumbBlob,
            displayBlob: pre.displayBlob,
            dhash: pre.dhash,
            dominantColor: pre.dominantColor,
            ocrText: '',
            collections: [],
            status: 'pending',
            isFavorite: 0,
          };

          await addScreenshotRecord(record);
          added++;
          enqueueJobs([{ id, filename: item.file.name }]);
        } catch {
          skipped++;
        }
      }

      return { added, skipped };
    },
    [enqueueJobs, initModels]
  );

  const encodeText = useCallback(
    (text: string): Promise<Float32Array | null> => {
      if (modelProgress.stage !== 'ready') return Promise.resolve(null);
      const worker = ensureWorker();
      const requestId = crypto.randomUUID();

      return new Promise((resolve) => {
        textResolversRef.current.set(requestId, resolve);
        worker.postMessage({ type: 'ENCODE_TEXT', requestId, text });
      });
    },
    [ensureWorker, modelProgress.stage]
  );

  const reindexAll = useCallback(async () => {
    const all = await getAllScreenshots();
    if (all.length === 0) return;

    initModels();
    enqueueJobs(
      all.map((item) => ({ id: item.id, filename: item.filename }))
    );
  }, [enqueueJobs, initModels]);

  const reindexSingle = useCallback(
    (item: ScreenshotRecord) => {
      initModels();
      enqueueJobs([{ id: item.id, filename: item.filename }], true);
    },
    [enqueueJobs, initModels]
  );

  const hdScanSingle = useCallback(async (item: ScreenshotRecord): Promise<string> => {
    const hdText = await runGeminiHdOcr(item.displayBlob);
    await updateIndexedScreenshot(item.id, {
      ocrText: hdText,
      embedding: item.embedding,
      collections: item.collections,
      status: 'indexed',
    });
    return hdText;
  }, []);

  return {
    modelProgress,
    indexing,
    hdOcrEnabled,
    setHdOcrEnabled,
    initModels,
    ingestFiles,
    reindexAll,
    reindexSingle,
    hdScanSingle,
    encodeText,
  };
}
