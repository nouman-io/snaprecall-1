import { useEffect, useMemo, useRef, useState } from 'react';
import { cleanQuery, hybridSearch } from '../lib/searchEngine';
import type { CollectionSlug, ScreenshotRecord, SearchMode, SearchResult } from '../types/screenshot';

export interface UseSearchParams {
  screenshots: ScreenshotRecord[];
  query: string;
  mode: SearchMode;
  collection: CollectionSlug | 'all' | 'favorites';
  encodeText?: (text: string) => Promise<Float32Array | null>;
  debounceMs?: number;
}

export interface UseSearchReturn {
  results: SearchResult[];
  isSearching: boolean;
  totalCount: number;
  searchLatencyMs: number;
}

const MAX_EMBEDDING_CACHE = 50;

/**
 * TRACK 4 — Reactive Hybrid Search Hook
 * Combines live screenshots with debounced CLIP text encoding and instant Fuzzy OCR search.
 */
export function useSearch({
  screenshots,
  query,
  mode,
  collection,
  encodeText,
  debounceMs = 220,
}: UseSearchParams): UseSearchReturn {
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [queryEmbedding, setQueryEmbedding] = useState<Float32Array | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);

  // Small in-memory LRU cache so repeated queries encode in 0ms
  const embeddingCacheRef = useRef<Map<string, Float32Array>>(new Map());

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [query, debounceMs]);

  const cleaned = useMemo(() => cleanQuery(debouncedQuery), [debouncedQuery]);

  useEffect(() => {
    let cancelled = false;

    async function resolveEmbedding() {
      if (!cleaned || mode === 'text' || !encodeText) {
        setQueryEmbedding(null);
        setIsEncoding(false);
        return;
      }

      const cached = embeddingCacheRef.current.get(cleaned);
      if (cached) {
        setQueryEmbedding(cached);
        setIsEncoding(false);
        return;
      }

      setQueryEmbedding(null);
      setIsEncoding(true);
      try {
        const vec = await encodeText(cleaned);
        if (!cancelled) {
          if (vec) {
            const cache = embeddingCacheRef.current;
            if (cache.size >= MAX_EMBEDDING_CACHE) {
              const oldestKey = cache.keys().next().value;
              if (oldestKey !== undefined) cache.delete(oldestKey);
            }
            cache.set(cleaned, vec);
          }
          setQueryEmbedding(vec);
        }
      } catch {
        if (!cancelled) setQueryEmbedding(null);
      } finally {
        if (!cancelled) setIsEncoding(false);
      }
    }

    void resolveEmbedding();
    return () => {
      cancelled = true;
    };
  }, [cleaned, mode, encodeText]);

  const { results, searchLatencyMs } = useMemo(() => {
    const t0 = performance.now();
    const ranked = hybridSearch(debouncedQuery, screenshots, queryEmbedding, {
      mode,
      collection,
    });
    const elapsed = Math.round((performance.now() - t0) * 10) / 10;
    return { results: ranked, searchLatencyMs: elapsed };
  }, [debouncedQuery, screenshots, queryEmbedding, mode, collection]);

  return {
    results,
    isSearching: isEncoding,
    totalCount: screenshots.length,
    searchLatencyMs,
  };
}
