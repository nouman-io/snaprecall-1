import { useEffect, useRef, useState } from 'react';

/**
 * Memory-safe Blob -> ObjectURL hook.
 * Always revokes previous ObjectURLs on change or unmount to prevent memory leaks.
 * Passing a stable `cacheKey` (e.g. screenshot ID) avoids re-creating URLs when Dexie re-emits cloned Blobs.
 */
export function useObjectUrl(blob: Blob | undefined | null, cacheKey?: string): string | null {
  const [url, setUrl] = useState<string | null>(null);
  const blobRef = useRef(blob);
  blobRef.current = blob;
  const hasBlob = Boolean(blob);
  const depKey = cacheKey ?? blob;

  useEffect(() => {
    const currentBlob = blobRef.current;
    if (!hasBlob || !currentBlob) {
      setUrl(null);
      return;
    }

    const nextUrl = URL.createObjectURL(currentBlob);
    setUrl(nextUrl);

    return () => {
      URL.revokeObjectURL(nextUrl);
    };
  }, [depKey, hasBlob]);

  return url;
}
