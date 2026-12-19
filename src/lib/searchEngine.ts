import type {
  CollectionSlug,
  ScreenshotRecord,
  SearchMode,
  SearchResult,
} from '../types/screenshot';

/**
 * TRACK 4 — On-Device Hybrid Search Engine
 * 1. Roman Urdu / code-mixed stopword cleaner ('wo', 'wala', 'ka', 'ki', 'dikhao')
 * 2. Fast 512-d Float32Array CLIP cosine similarity
 * 3. Fuzzy BM25 OCR search (exact + prefix + Levenshtein <= 1 for OCR typos like 'JazzCesh' / '25O0')
 * 4. Adaptive Reciprocal Rank Fusion (RRF)
 */

const ROMAN_URDU_STOPWORDS = new Set([
  'wo',
  'woh',
  'wala',
  'wali',
  'walay',
  'ka',
  'ki',
  'ke',
  'ko',
  'mein',
  'main',
  'me',
  'se',
  'sy',
  'par',
  'pr',
  'pe',
  'dikhao',
  'dikha',
  'dikhado',
  'batao',
  'mujhe',
  'mujhy',
  'mera',
  'meri',
  'mere',
  'tha',
  'thi',
  'the',
  'hai',
  'hain',
  'ek',
  'aik',
  'please',
  'pls',
  'show',
  'find',
  'screenshot',
  'screenshots',
  'pic',
  'photo',
  'image',
]);

const ENTITY_HINT_REGEX =
  /\b(\d{2,}|rs\.?|pkr|jazzcash|easypaisa|sadapay|nayapay|tid|iban|typeerror|syntaxerror|referenceerror|err_|404|500|localhost|deadline|hackathon)\b/i;

const OCR_GLUE_WORDS = new Set([
  'the',
  'and',
  'with',
  'for',
  'that',
  'this',
  'from',
  'are',
  'was',
  'were',
  'you',
  'your',
  'have',
  'has',
]);

export function cleanQuery(raw: string): string {
  const normalized = raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s._:-]/gu, ' ')
    .trim();

  if (!normalized) return '';

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const filtered = tokens.filter((t) => !ROMAN_URDU_STOPWORDS.has(t));

  // If every single word was a stopword, fall back to original tokens
  return (filtered.length > 0 ? filtered : tokens).join(' ');
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0);
}

/**
 * Zero-allocation edit distance <= 1 check.
 * Catches small OCR typos like "jazzcesh" -> "jazzcash" or "25o0" -> "2500".
 */
function isWithinEditDistance1(a: string, b: string): boolean {
  if (a === b) return true;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > 1) return false;

  if (lenA === lenB) {
    let diffs = 0;
    for (let i = 0; i < lenA; i++) {
      if (a.charCodeAt(i) !== b.charCodeAt(i) && ++diffs > 1) return false;
    }
    return true;
  }

  const shorter = lenA < lenB ? a : b;
  const longer = lenA < lenB ? b : a;
  let i = 0;
  let j = 0;
  let skipped = false;
  while (i < shorter.length && j < longer.length) {
    if (shorter.charCodeAt(i) === longer.charCodeAt(j)) {
      i++;
      j++;
    } else {
      if (skipped) return false;
      skipped = true;
      j++;
    }
  }
  return true;
}

const docTokensCache = new WeakMap<ScreenshotRecord, string[]>();

function getDocTokens(s: ScreenshotRecord): string[] {
  let tokens = docTokensCache.get(s);
  if (!tokens) {
    tokens = tokenize(`${s.ocrText || ''} ${s.filename || ''}`);
    docTokensCache.set(s, tokens);
  }
  return tokens;
}

/**
 * Normalize common OCR look-alike confusions in numeric tokens (O -> 0, l/I -> 1, S -> 5).
 */
function normalizeNumericConfusions(token: string): string {
  return token.replace(/[oO]/g, '0').replace(/[lI|]/g, '1').replace(/[sS]/g, '5');
}

/**
 * Cosine similarity between two Float32Array vectors.
 * Handles both L2-normalized and unnormalized vectors safely.
 */
export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < len; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 1e-8 ? dot / denom : 0;
}

/**
 * Extract a short readable snippet from OCR text centered around the best matching query term.
 */
export function extractOcrSnippet(ocrText: string, queryTokens: string[], maxLen = 110): string | undefined {
  if (!ocrText || queryTokens.length === 0) return undefined;

  const cleanText = ocrText.replace(/\s+/g, ' ').trim();
  if (!cleanText) return undefined;

  const lower = cleanText.toLowerCase();
  let matchIndex = -1;

  for (const token of queryTokens) {
    if (token.length < 2) continue;
    const idx = lower.indexOf(token);
    if (idx !== -1) {
      matchIndex = idx;
      break;
    }
  }

  if (matchIndex === -1) {
    return cleanText.length > maxLen ? `${cleanText.slice(0, maxLen).trim()}…` : cleanText;
  }

  const half = Math.floor(maxLen / 2);
  const start = Math.max(0, matchIndex - half);
  const end = Math.min(cleanText.length, start + maxLen);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < cleanText.length ? '…' : '';
  return `${prefix}${cleanText.slice(start, end).trim()}${suffix}`;
}

interface OcrScoreEntry {
  screenshot: ScreenshotRecord;
  rawScore: number;
  matchedTokens: number;
  snippet?: string;
}

/**
 * Fuzzy BM25-inspired OCR + Filename scoring across screenshots.
 */
function scoreOcrCandidates(
  queryTokens: string[],
  screenshots: ScreenshotRecord[]
): Map<string, OcrScoreEntry> {
  const results = new Map<string, OcrScoreEntry>();
  if (queryTokens.length === 0 || screenshots.length === 0) return results;

  const nonGlue = queryTokens.filter((t) => !OCR_GLUE_WORDS.has(t));
  const effectiveTokens = nonGlue.length > 0 ? nonGlue : queryTokens;

  const docTokenLists: string[][] = screenshots.map(getDocTokens);

  const avgDocLen =
    docTokenLists.reduce((sum, list) => sum + list.length, 0) / Math.max(1, screenshots.length);

  // Document frequency for IDF weighting
  const df = new Map<string, number>();
  for (const qToken of effectiveTokens) {
    let count = 0;
    for (const docTokens of docTokenLists) {
      if (docTokens.some((dt) => dt === qToken || dt.startsWith(qToken))) {
        count++;
      }
    }
    df.set(qToken, count);
  }

  const N = screenshots.length;
  const k1 = 1.2;
  const b = 0.75;

  for (let i = 0; i < screenshots.length; i++) {
    const docTokens = docTokenLists[i];
    if (docTokens.length === 0) continue;

    let totalScore = 0;
    let matchedTokens = 0;

    for (const qToken of effectiveTokens) {
      const isNumericQuery = /^\d+$/.test(qToken);
      let tf = 0;

      for (const dToken of docTokens) {
        if (dToken === qToken) {
          tf += 1.0;
        } else if (qToken.length >= 3 && dToken.startsWith(qToken)) {
          tf += 0.85;
        } else if (isNumericQuery && dToken.length === qToken.length) {
          if (normalizeNumericConfusions(dToken) === qToken) {
            tf += 0.9;
          }
        } else if (qToken.length >= 4 && Math.abs(dToken.length - qToken.length) <= 1) {
          if (isWithinEditDistance1(qToken, dToken)) {
            tf += 0.7;
          }
        }
      }

      if (tf > 0) {
        matchedTokens++;
        const docFreq = df.get(qToken) ?? 0;
        const idf = Math.log(1 + (N - docFreq + 0.5) / (docFreq + 0.5));
        const bm25 = (idf * (tf * (k1 + 1))) / (tf + k1 * (1 - b + (b * docTokens.length) / Math.max(1, avgDocLen)));
        // Boost exact numeric / currency hits (e.g. "2500" in JazzCash receipt)
        totalScore += isNumericQuery ? bm25 * 1.45 : bm25;
      }
    }

    if (totalScore > 0) {
      // Bonus when multiple query terms match in the same screenshot
      const coverageBoost = 1 + (matchedTokens / effectiveTokens.length) * 0.6;
      const finalRaw = totalScore * coverageBoost;
      results.set(screenshots[i].id, {
        screenshot: screenshots[i],
        rawScore: finalRaw,
        matchedTokens,
        snippet: extractOcrSnippet(screenshots[i].ocrText, effectiveTokens),
      });
    }
  }

  return results;
}

export interface HybridSearchOptions {
  mode?: SearchMode;
  collection?: CollectionSlug | 'all' | 'favorites';
  limit?: number;
  minVisualScore?: number;
}

/**
 * Main On-Device Hybrid Search Engine (CLIP Vector + Fuzzy BM25 OCR + Adaptive RRF).
 */
export function hybridSearch(
  rawQuery: string,
  screenshots: ScreenshotRecord[],
  queryEmbedding: Float32Array | null,
  options: HybridSearchOptions = {}
): SearchResult[] {
  const {
    mode = 'hybrid',
    collection = 'all',
    limit = 60,
    minVisualScore = 0.24,
  } = options;

  // 1. Pre-filter by collection / favorites
  const pool = screenshots.filter((s) => {
    if (collection === 'favorites') return s.isFavorite === 1;
    if (collection !== 'all') return s.collections.includes(collection);
    return true;
  });

  const cleaned = cleanQuery(rawQuery);
  if (!cleaned) {
    return pool.map((screenshot) => ({
      screenshot,
      score: 1,
      visualScore: 0,
      ocrScore: 0,
      matchReason: 'hybrid',
    }));
  }

  const queryTokens = tokenize(cleaned);
  const hasEntityOrNumberHint = ENTITY_HINT_REGEX.test(cleaned);

  // 2A. Visual Ranking (CLIP Cosine Similarity) — keep only high-confidence & near-top matches
  const visualList: Array<{ id: string; score: number }> = [];
  const visualMap = new Map<string, number>();

  if ((mode === 'hybrid' || mode === 'visual') && queryEmbedding && queryEmbedding.length > 0) {
    for (const s of pool) {
      if (!s.embedding || s.embedding.length === 0) continue;
      const sim = cosineSimilarity(queryEmbedding, s.embedding);
      visualMap.set(s.id, sim);
      if (sim >= minVisualScore) {
        visualList.push({ id: s.id, score: sim });
      }
    }
    visualList.sort((a, b) => b.score - a.score);
  }

  const topVisualScore = visualList.length > 0 ? visualList[0].score : 0;
  const visualCutoff = Math.max(minVisualScore, topVisualScore - 0.035);
  const prunedVisualList = visualList.filter((item) => item.score >= visualCutoff);
  const visualRankMap = new Map<string, number>();
  prunedVisualList.forEach((item, idx) => visualRankMap.set(item.id, idx + 1));

  // 2B. OCR Ranking (Fuzzy BM25) — prune weak partial hits when a strong match exists
  const ocrMap =
    mode === 'hybrid' || mode === 'text' ? scoreOcrCandidates(queryTokens, pool) : new Map<string, OcrScoreEntry>();

  const ocrList = Array.from(ocrMap.values()).sort((a, b) => b.rawScore - a.rawScore);
  const maxOcrRaw = ocrList.length > 0 ? ocrList[0].rawScore : 1;
  const prunedOcrList = ocrList.filter(
    (item) => ocrList.length <= 1 || item.rawScore / maxOcrRaw >= 0.35
  );
  const ocrRankMap = new Map<string, number>();
  prunedOcrList.forEach((item, idx) => ocrRankMap.set(item.screenshot.id, idx + 1));

  // 3. Adaptive Reciprocal Rank Fusion (RRF)
  const RRF_K = 60;
  const candidateIds = new Set<string>();
  if (mode === 'visual') {
    prunedVisualList.forEach((v) => candidateIds.add(v.id));
  } else if (mode === 'text') {
    prunedOcrList.forEach((o) => candidateIds.add(o.screenshot.id));
  } else {
    prunedOcrList.forEach((o) => candidateIds.add(o.screenshot.id));
    if (prunedOcrList.length === 0) {
      prunedVisualList.forEach((v) => candidateIds.add(v.id));
    } else {
      const hybridVisualFloor = Math.max(
        hasEntityOrNumberHint ? 0.29 : 0.26,
        topVisualScore - 0.015
      );
      for (const v of prunedVisualList) {
        if (ocrRankMap.has(v.id) || v.score >= hybridVisualFloor) {
          candidateIds.add(v.id);
        }
      }
    }
  }

  const byId = new Map(pool.map((s) => [s.id, s]));
  const fused: SearchResult[] = [];

  for (const id of candidateIds) {
    const screenshot = byId.get(id);
    if (!screenshot) continue;

    const vRank = visualRankMap.get(id);
    const oRank = ocrRankMap.get(id);
    const vScore = visualMap.get(id) ?? 0;
    const ocrEntry = oRank !== undefined ? ocrMap.get(id) : undefined;
    const normalizedOcr = ocrEntry ? Math.min(1, ocrEntry.rawScore / Math.max(0.01, maxOcrRaw)) : 0;

    let finalScore = 0;
    let matchReason: 'hybrid' | 'visual' | 'ocr' = 'hybrid';

    if (mode === 'visual') {
      finalScore = vScore;
      matchReason = 'visual';
    } else if (mode === 'text') {
      finalScore = normalizedOcr;
      matchReason = 'ocr';
    } else {
      // Adaptive RRF weights
      const hasOcrHit = oRank !== undefined;
      const wOcr = hasEntityOrNumberHint && hasOcrHit ? 0.72 : 0.48;
      const wClip = 1 - wOcr;

      const rrfClip = vRank !== undefined ? wClip * (1 / (RRF_K + vRank)) : 0;
      const rrfOcr = oRank !== undefined ? wOcr * (1 / (RRF_K + oRank)) : 0;

      // Small tie-breaker using raw cosine & OCR coverage
      finalScore = rrfClip + rrfOcr + vScore * 0.002 + normalizedOcr * 0.002;

      if (vRank !== undefined && oRank !== undefined) {
        matchReason = 'hybrid';
      } else if (oRank !== undefined) {
        matchReason = 'ocr';
      } else {
        matchReason = 'visual';
      }
    }

    fused.push({
      screenshot,
      score: finalScore,
      visualScore: Math.max(0, Math.min(1, vScore)),
      ocrScore: normalizedOcr,
      matchReason,
      ocrSnippet: ocrEntry?.snippet,
    });
  }

  fused.sort((a, b) => b.score - a.score);
  return fused.slice(0, limit);
}

/**
 * Reverse Visual Search: Find screenshots most visually similar to a target screenshot.
 */
export function findVisuallySimilar(
  target: ScreenshotRecord,
  allScreenshots: ScreenshotRecord[],
  limit = 6
): SearchResult[] {
  if (!target.embedding || target.embedding.length === 0) return [];

  const matches: SearchResult[] = [];
  for (const s of allScreenshots) {
    if (s.id === target.id || !s.embedding || s.embedding.length === 0) continue;
    const sim = cosineSimilarity(target.embedding, s.embedding);
    if (sim >= 0.5) {
      matches.push({
        screenshot: s,
        score: sim,
        visualScore: sim,
        ocrScore: 0,
        matchReason: 'visual',
      });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, limit);
}
