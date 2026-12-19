import { cosineSimilarity } from './searchEngine';
import type { CollectionSlug, DuplicateCluster, ScreenshotRecord } from '../types/screenshot';

/**
 * TRACK 5 — Smart Intelligence Engine
 * 1. Automatic Collections (Zero-Shot CLIP Cosine + High-Precision OCR Regex Boosters)
 * 2. 3-Tier Duplicate & Near-Duplicate Clustering (SHA-256 + dHash Hamming + CLIP Cosine)
 */

export interface CollectionMeta {
  slug: CollectionSlug;
  label: string;
  description: string;
  accentClass: string;
  prompt: string;
}

export const COLLECTION_LIST: CollectionMeta[] = [
  {
    slug: 'ui-design',
    label: 'UI & Design',
    description: 'Dashboards, websites, mobile screens & design inspiration',
    accentClass: 'text-[#059669] bg-[#059669]/10 border-[#059669]/25',
    prompt: 'dark mode web dashboard user interface design mockup buttons charts website layout',
  },
  {
    slug: 'receipts-payments',
    label: 'Receipts & Payments',
    description: 'JazzCash, EasyPaisa, bank transfers, invoices & bills',
    accentClass: 'text-[#0052CC] bg-[#0066FF]/12 border-[#0066FF]/30',
    prompt: 'mobile payment transaction receipt invoice bank transfer confirmation money paid',
  },
  {
    slug: 'code-errors',
    label: 'Code & Errors',
    description: 'VS Code, terminal stack traces, browser console & debugging logs',
    accentClass: 'text-[#DC2626] bg-[#DC2626]/10 border-[#DC2626]/25',
    prompt: 'programming source code editor terminal console stack trace javascript error message',
  },
  {
    slug: 'events-deadlines',
    label: 'Events & Deadlines',
    description: 'Hackathon posters, registration dates & announcements',
    accentClass: 'text-violet-700 bg-violet-50 border-violet-200',
    prompt: 'hackathon event announcement poster registration deadline date flyer competition',
  },
  {
    slug: 'chats-social',
    label: 'Chats & Social',
    description: 'WhatsApp, Discord, Twitter/X, LinkedIn & social posts',
    accentClass: 'text-sky-700 bg-sky-50 border-sky-200',
    prompt: 'mobile chat messaging conversation whatsapp discord tweet social media post',
  },
  {
    slug: 'notes-docs',
    label: 'Notes & Docs',
    description: 'Lecture slides, PDF pages, articles & study notes',
    accentClass: 'text-slate-700 bg-slate-100 border-slate-200',
    prompt: 'presentation slide document article study notes textbook page documentation',
  },
];

export const COLLECTION_PROMPTS: Record<CollectionSlug, string> = Object.fromEntries(
  COLLECTION_LIST.map((c) => [c.slug, c.prompt])
) as Record<CollectionSlug, string>;

export const COLLECTION_META_MAP: Record<CollectionSlug, CollectionMeta> = Object.fromEntries(
  COLLECTION_LIST.map((c) => [c.slug, c])
) as Record<CollectionSlug, CollectionMeta>;

const OCR_COLLECTION_RULES: Record<CollectionSlug, RegExp[]> = {
  'receipts-payments': [
    /\b(jazzcash|easypaisa|sadapay|nayapay|raast|meezan|hbl|ubl)\b/i,
    /\b(rs\.?|pkr|usd|\$)\s*\d/i,
    /\b(tid|trx|transaction id|iban|paid|payment successful|receipt|invoice|transfer)\b/i,
  ],
  'code-errors': [
    /\b(typeerror|syntaxerror|referenceerror|rangeerror|uncaught|exception|traceback)\b/i,
    /\b(npm err|vite|webpack|eslint|localhost:\d+|console\.(log|error)|stack trace)\b/i,
    /\b(const |let |function |import |export |async |await |return |def |class )\b/,
  ],
  'events-deadlines': [
    /\b(hackathon|register now|registration|deadline|last date|apply by|submission)\b/i,
    /\b(bootcamp|workshop|webinar|prize pool|schedule|agenda|venue)\b/i,
  ],
  'ui-design': [
    /\b(dashboard|analytics|overview|revenue|active users|settings|sidebar|figma|dribbble)\b/i,
    /\b(sign in|get started|pricing|upgrade|pro plan|dark mode)\b/i,
  ],
  'chats-social': [
    /\b(typing\.\.\.|online|last seen|replied to|forwarded|retweet|likes|comments|followers)\b/i,
    /\b(whatsapp|discord|instagram|linkedin|telegram)\b/i,
  ],
  'notes-docs': [
    /\b(chapter|lecture|summary|definition|theorem|introduction|conclusion|abstract|page \d+)\b/i,
  ],
};

function computeOcrRuleScore(slug: CollectionSlug, ocrText: string): number {
  if (!ocrText) return 0;
  const rules = OCR_COLLECTION_RULES[slug];
  let hits = 0;
  for (const regex of rules) {
    if (regex.test(ocrText)) hits++;
  }
  if (hits === 0) return 0;
  return Math.min(1, 0.55 + (hits - 1) * 0.25);
}

/**
 * Classifies a screenshot into 1–2 Automatic Collections using:
 *   Final Score = 0.65 * Zero-Shot CLIP Similarity + 0.35 * OCR Rule Score
 * Works gracefully even if CLIP category embeddings aren't available yet (falls back to OCR rules).
 */
export function classifyScreenshot(
  embedding: Float32Array | undefined,
  ocrText: string,
  categoryEmbeddings?: Partial<Record<CollectionSlug, Float32Array>>
): CollectionSlug[] {
  const scored: Array<{ slug: CollectionSlug; score: number; ocrHit: number }> = [];

  for (const meta of COLLECTION_LIST) {
    const slug = meta.slug;
    const catVec = categoryEmbeddings?.[slug];
    const clipScore = embedding && catVec ? Math.max(0, cosineSimilarity(embedding, catVec)) : 0;
    const ocrScore = computeOcrRuleScore(slug, ocrText);

    const combined =
      catVec && embedding
        ? clipScore * 0.65 + ocrScore * 0.35
        : ocrScore;

    scored.push({ slug, score: combined, ocrHit: ocrScore });
  }

  scored.sort((a, b) => b.score - a.score);

  const hasCategoryEmbeddings = Boolean(
    embedding && categoryEmbeddings && Object.keys(categoryEmbeddings).length > 0
  );
  const selected: CollectionSlug[] = [];
  const threshold = hasCategoryEmbeddings ? 0.22 : 0.45;

  for (const candidate of scored) {
    if (selected.length >= 2) break;
    if (candidate.score >= threshold) {
      // Only add a 2nd collection if it's genuinely strong (within 85% of top score or explicit OCR hit)
      if (
        selected.length === 0 ||
        candidate.ocrHit >= 0.55 ||
        candidate.score >= scored[0].score * 0.85
      ) {
        selected.push(candidate.slug);
      }
    }
  }

  return selected;
}

/**
 * Computes Hamming distance between two 16-char (64-bit) hex perceptual hashes (dHash).
 */
export function hammingDistanceHex(hexA: string, hexB: string): number {
  if (!hexA || !hexB || hexA.length !== hexB.length) return 64;
  let dist = 0;
  for (let i = 0; i < hexA.length; i++) {
    let xor = parseInt(hexA[i], 16) ^ parseInt(hexB[i], 16);
    while (xor > 0) {
      dist += xor & 1;
      xor >>= 1;
    }
  }
  return dist;
}

/**
 * Picks the best screenshot to keep in a duplicate cluster:
 * 1. Highest pixel resolution (width * height)
 * 2. Largest original file size
 * 3. Earliest capturedAt (original capture)
 */
function pickRecommendedKeep(members: ScreenshotRecord[]): string {
  const sorted = [...members].sort((a, b) => {
    const resDiff = b.width * b.height - a.width * a.height;
    if (resDiff !== 0) return resDiff;
    const sizeDiff = b.fileSize - a.fileSize;
    if (sizeDiff !== 0) return sizeDiff;
    return a.capturedAt - b.capturedAt;
  });
  return sorted[0].id;
}

/**
 * 3-Tier Duplicate & Near-Duplicate Clustering Engine:
 * - Tier 1 (Exact): Identical SHA-256 hash
 * - Tier 2 (Perceptual): 64-bit dHash Hamming distance <= 8
 * - Tier 3 (Semantic): CLIP cosine similarity >= 0.95 with aspect ratio within 15%
 *
 * Uses Union-Find to cleanly group transitive duplicates into single clusters.
 */
export function findDuplicateClusters(
  screenshots: ScreenshotRecord[],
  options: { maxHamming?: number; minClipCosine?: number } = {}
): DuplicateCluster[] {
  const { maxHamming = 8, minClipCosine = 0.95 } = options;
  const n = screenshots.length;
  if (n < 2) return [];

  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  interface EdgeMeta {
    matchType: 'exact' | 'perceptual' | 'semantic';
    similarity: number;
  }
  const edges: Array<{ i: number; j: number; meta: EdgeMeta }> = [];

  for (let i = 0; i < n; i++) {
    const a = screenshots[i];
    const ratioA = a.width / Math.max(1, a.height);

    for (let j = i + 1; j < n; j++) {
      const b = screenshots[j];

      // Tier 1: Exact SHA-256
      if (a.sha256 && b.sha256 && a.sha256 === b.sha256) {
        union(i, j);
        edges.push({ i, j, meta: { matchType: 'exact', similarity: 1.0 } });
        continue;
      }

      // Tier 2: Perceptual dHash
      if (a.dhash && b.dhash) {
        const hamming = hammingDistanceHex(a.dhash, b.dhash);
        if (hamming <= maxHamming) {
          const sim = Math.max(0.85, 1 - hamming / 64);
          union(i, j);
          edges.push({ i, j, meta: { matchType: 'perceptual', similarity: sim } });
          continue;
        }
      }

      // Tier 3: Semantic CLIP Cosine Similarity
      if (a.embedding && b.embedding && a.embedding.length > 0 && b.embedding.length > 0) {
        const ratioB = b.width / Math.max(1, b.height);
        const ratioDiff = Math.abs(ratioA - ratioB) / Math.max(ratioA, ratioB);
        if (ratioDiff <= 0.15) {
          const cos = cosineSimilarity(a.embedding, b.embedding);
          if (cos >= minClipCosine) {
            union(i, j);
            edges.push({ i, j, meta: { matchType: 'semantic', similarity: cos } });
          }
        }
      }
    }
  }

  // Group indices by Union-Find root
  const groups = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    const root = find(i);
    const list = groups.get(root);
    if (list) list.push(i);
    else groups.set(root, [i]);
  }

  const clusters: DuplicateCluster[] = [];
  const typePriority: Record<'exact' | 'perceptual' | 'semantic', number> = {
    exact: 3,
    perceptual: 2,
    semantic: 1,
  };

  const groupMeta = new Map<
    number,
    { bestType: 'exact' | 'perceptual' | 'semantic'; maxSim: number }
  >();
  for (const e of edges) {
    const root = find(e.i);
    const existing = groupMeta.get(root);
    if (!existing) {
      groupMeta.set(root, { bestType: e.meta.matchType, maxSim: e.meta.similarity });
    } else {
      if (e.meta.similarity > existing.maxSim) existing.maxSim = e.meta.similarity;
      if (typePriority[e.meta.matchType] > typePriority[existing.bestType]) {
        existing.bestType = e.meta.matchType;
      }
    }
  }

  for (const [root, indices] of groups.entries()) {
    if (indices.length < 2) continue;

    const meta = groupMeta.get(root) ?? { bestType: 'semantic' as const, maxSim: 0 };

    const members = indices
      .map((idx) => screenshots[idx])
      .sort((a, b) => b.width * b.height - a.width * a.height);

    clusters.push({
      id: `dup-${root}-${members[0].id.slice(0, 6)}`,
      matchType: meta.bestType,
      similarity: Math.round(meta.maxSim * 1000) / 1000,
      recommendedKeepId: pickRecommendedKeep(members),
      members,
    });
  }

  clusters.sort((a, b) => b.similarity - a.similarity || b.members.length - a.members.length);
  return clusters;
}
