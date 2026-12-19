import {
  AutoProcessor,
  AutoTokenizer,
  CLIPTextModelWithProjection,
  CLIPVisionModelWithProjection,
  RawImage,
  env,
} from '@huggingface/transformers';
import { createWorker, type Worker as TesseractWorker } from 'tesseract.js';
import { COLLECTION_PROMPTS, classifyScreenshot } from '../lib/intelligence';
import type { CollectionSlug } from '../types/screenshot';

/**
 * TRACK 3 — Dedicated AI Web Worker (100% On-Device, Off-Main-Thread)
 * - OCR: Tesseract.js (eng) — loads first (~5 MB) so text search works within seconds
 * - CLIP: Xenova/clip-vit-base-patch32 (q8 quantized) — WebGPU with automatic WASM fallback
 * - Auto-Collections: Pre-encodes 6 zero-shot CLIP category vectors once at startup
 */

env.allowLocalModels = false;
env.useBrowserCache = true;

const CLIP_MODEL_ID = 'Xenova/clip-vit-base-patch32';

type WorkerDevice = 'webgpu' | 'wasm';

interface TensorLike {
  data: Float32Array | ArrayLike<number>;
  dims?: number[];
}

let ocrWorker: TesseractWorker | null = null;
let tokenizer: Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>> | null = null;
let processor: Awaited<ReturnType<typeof AutoProcessor.from_pretrained>> | null = null;
let visionModel: Awaited<ReturnType<typeof CLIPVisionModelWithProjection.from_pretrained>> | null = null;
let textModel: Awaited<ReturnType<typeof CLIPTextModelWithProjection.from_pretrained>> | null = null;
let categoryEmbeddings: Partial<Record<CollectionSlug, Float32Array>> = {};
let activeDevice: WorkerDevice = 'wasm';
let initPromise: Promise<void> | null = null;
let isClipReady = false;
let ocrReadyPromise: Promise<void> | null = null;

async function ensureOcrWorker(): Promise<void> {
  if (ocrWorker) return;
  if (!ocrReadyPromise) {
    ocrReadyPromise = createWorker('eng')
      .then(async (worker) => {
        // Keep column spacing while skipping unused hOCR/TSV serialization
        await worker.setParameters({
          preserve_interword_spaces: '1',
          tessjs_create_hocr: '0',
          tessjs_create_tsv: '0',
        });
        ocrWorker = worker;
      })
      .catch((err) => {
        ocrReadyPromise = null;
        throw err;
      });
  }
  await ocrReadyPromise;
}

function l2Normalize(vec: ArrayLike<number>): Float32Array {
  const out = new Float32Array(vec.length);
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    const v = Number(vec[i]);
    out[i] = v;
    sumSq += v * v;
  }
  const norm = Math.sqrt(sumSq);
  if (norm > 1e-8) {
    for (let i = 0; i < out.length; i++) {
      out[i] /= norm;
    }
  }
  return out;
}

async function detectDevice(): Promise<WorkerDevice> {
  try {
    const nav = self.navigator as Navigator & {
      gpu?: { requestAdapter: () => Promise<unknown | null> };
    };
    if (nav?.gpu) {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) return 'webgpu';
    }
  } catch {
    // Fall back safely to WASM
  }
  return 'wasm';
}

async function encodeTextVector(text: string): Promise<Float32Array | null> {
  if (!tokenizer || !textModel || !text.trim()) return null;
  const inputs = tokenizer([text], { padding: true, truncation: true });
  const output = (await textModel(inputs)) as { text_embeds?: TensorLike };
  if (!output?.text_embeds?.data) return null;
  return l2Normalize(output.text_embeds.data);
}

async function encodeImageVector(blob: Blob): Promise<Float32Array | undefined> {
  if (!processor || !visionModel) return undefined;
  const image = await RawImage.fromBlob(blob);
  const inputs = await processor(image);
  const output = (await visionModel(inputs)) as { image_embeds?: TensorLike };
  if (!output?.image_embeds?.data) return undefined;
  return l2Normalize(output.image_embeds.data);
}

async function initModels(): Promise<void> {
  if (isClipReady) {
    self.postMessage({
      type: 'MODEL_PROGRESS',
      payload: {
        stage: 'ready',
        clipProgress: 100,
        ocrReady: Boolean(ocrWorker),
        device: activeDevice,
      },
    });
    return;
  }

  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      // Stage 1: Fast OCR Worker (~5 MB)
      self.postMessage({
        type: 'MODEL_PROGRESS',
        payload: {
          stage: 'loading-ocr',
          clipProgress: 0,
          ocrReady: false,
          device: 'unknown',
        },
      });

      await ensureOcrWorker();

      activeDevice = await detectDevice();

      self.postMessage({
        type: 'MODEL_PROGRESS',
        payload: {
          stage: 'loading-clip',
          clipProgress: 5,
          ocrReady: true,
          device: activeDevice,
        },
      });

      // Track per-file download progress for smooth 0..100% progress bar
      const fileProgress = new Map<string, number>();
      let lastPct = -1;
      const onProgress = (info: { status?: string; file?: string; progress?: number }) => {
        if (info.file && typeof info.progress === 'number') {
          fileProgress.set(info.file, info.progress);
          const values = Array.from(fileProgress.values());
          const avg = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
          const pct = Math.min(98, Math.max(5, Math.round(avg)));
          if (pct === lastPct) return;
          lastPct = pct;
          self.postMessage({
            type: 'MODEL_PROGRESS',
            payload: {
              stage: 'loading-clip',
              clipProgress: pct,
              ocrReady: true,
              device: activeDevice,
            },
          });
        }
      };

      const loadClipOnDevice = async (device: WorkerDevice) => {
        const opts = { dtype: 'q8' as const, device, progress_callback: onProgress };
        const [vis, txt] = await Promise.all([
          CLIPVisionModelWithProjection.from_pretrained(CLIP_MODEL_ID, opts),
          CLIPTextModelWithProjection.from_pretrained(CLIP_MODEL_ID, opts),
          tokenizer
            ? Promise.resolve(tokenizer)
            : AutoTokenizer.from_pretrained(CLIP_MODEL_ID).then((t) => {
                tokenizer = t;
                return t;
              }),
          processor
            ? Promise.resolve(processor)
            : AutoProcessor.from_pretrained(CLIP_MODEL_ID).then((p) => {
                processor = p;
                return p;
              }),
        ]);
        visionModel = vis;
        textModel = txt;
      };

      try {
        await loadClipOnDevice(activeDevice);
      } catch {
        // Automatic fallback from WebGPU to WASM if adapter fails on a specific browser/GPU
        if (activeDevice === 'webgpu') {
          activeDevice = 'wasm';
          await loadClipOnDevice('wasm');
        } else {
          throw new Error('Failed to load CLIP model on WASM');
        }
      }

      // Batch-encode Zero-Shot Auto-Collection category text embeddings in one forward pass
      const nextCategoryEmbeddings: Partial<Record<CollectionSlug, Float32Array>> = {};
      const entries = Object.entries(COLLECTION_PROMPTS) as Array<[CollectionSlug, string]>;
      let batchedOk = false;
      if (tokenizer && textModel && entries.length > 0) {
        try {
          const inputs = tokenizer(
            entries.map(([, p]) => p),
            { padding: true, truncation: true }
          );
          const output = (await textModel(inputs)) as { text_embeds?: TensorLike };
          const data = output?.text_embeds?.data;
          const dims = output?.text_embeds?.dims;
          if (data && dims && dims.length === 2 && dims[0] === entries.length && dims[1] > 0) {
            const dim = dims[1];
            const arr = Float32Array.from(data);
            entries.forEach(([slug], i) => {
              nextCategoryEmbeddings[slug] = l2Normalize(arr.subarray(i * dim, (i + 1) * dim));
            });
            batchedOk = true;
          }
        } catch {
          // Fall back to sequential per-prompt encoding below
        }
      }
      if (!batchedOk) {
        for (const [slug, prompt] of entries) {
          const vec = await encodeTextVector(prompt);
          if (vec) nextCategoryEmbeddings[slug] = vec;
        }
      }
      categoryEmbeddings = nextCategoryEmbeddings;

      isClipReady = true;
      self.postMessage({
        type: 'MODEL_PROGRESS',
        payload: {
          stage: 'ready',
          clipProgress: 100,
          ocrReady: true,
          device: activeDevice,
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown AI initialization error';
      self.postMessage({
        type: 'MODEL_PROGRESS',
        payload: {
          stage: 'error',
          clipProgress: 0,
          ocrReady: Boolean(ocrWorker),
          device: activeDevice,
          errorMessage: message,
        },
      });
    }
  })().finally(() => {
    initPromise = null;
  });

  return initPromise;
}

/**
 * Preserves full Tesseract OCR text with natural line breaks (zero word/confidence dropping).
 */
function cleanOcrText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

self.onmessage = async (event: MessageEvent) => {
  const msg = event.data as
    | { type: 'INIT_MODELS' }
    | {
        type: 'INDEX_IMAGE';
        id: string;
        imageBlob?: Blob;
        ocrBlob?: Blob;
        skipOcr?: boolean;
        skipClip?: boolean;
        existingOcrText?: string;
      }
    | { type: 'ENCODE_TEXT'; requestId: string; text: string };

  if (!msg?.type) return;

  if (msg.type === 'INIT_MODELS') {
    await initModels();
    return;
  }

  if (msg.type === 'ENCODE_TEXT') {
    try {
      const embedding = await encodeTextVector(msg.text);
      self.postMessage({
        type: 'ENCODE_TEXT_RESULT',
        requestId: msg.requestId,
        embedding,
      });
    } catch (err) {
      self.postMessage({
        type: 'ENCODE_TEXT_RESULT',
        requestId: msg.requestId,
        embedding: null,
        error: err instanceof Error ? err.message : 'Text encode failed',
      });
    }
    return;
  }

  if (msg.type === 'INDEX_IMAGE') {
    try {
      const shouldRunOcr = !msg.skipOcr && Boolean(msg.ocrBlob);
      const shouldRunClip = !msg.skipClip && Boolean(msg.imageBlob);

      const ocrTask: Promise<string> = shouldRunOcr
        ? (async () => {
            await ensureOcrWorker();
            if (!ocrWorker || !msg.ocrBlob) return '';
            const ocrRes = await ocrWorker.recognize(
              msg.ocrBlob,
              {},
              { text: true, blocks: false, hocr: false, tsv: false }
            );
            return cleanOcrText(ocrRes?.data?.text ?? '');
          })()
        : Promise.resolve(msg.existingOcrText ?? '');

      // Do not block OCR if CLIP is still downloading; caller backfills CLIP when ready
      const clipTask: Promise<Float32Array | undefined> =
        shouldRunClip && isClipReady && msg.imageBlob
          ? encodeImageVector(msg.imageBlob)
          : Promise.resolve(undefined);

      const [ocrText, embedding] = await Promise.all([ocrTask, clipTask]);
      const needsClip = shouldRunClip && !embedding;

      // 3. Classify into Automatic Collections (Zero-Shot CLIP + OCR rules)
      const collections = classifyScreenshot(embedding, ocrText, categoryEmbeddings);

      self.postMessage({
        type: 'INDEX_IMAGE_RESULT',
        id: msg.id,
        ocrText,
        embedding,
        collections,
        needsClip,
      });
    } catch (err) {
      self.postMessage({
        type: 'INDEX_IMAGE_ERROR',
        id: msg.id,
        error: err instanceof Error ? err.message : 'Image indexing failed',
      });
    }
  }
};
