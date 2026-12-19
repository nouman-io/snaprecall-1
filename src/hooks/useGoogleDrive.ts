import { useCallback, useRef, useState } from 'react';
import {
  getGoogleClientId,
  requestGoogleDriveToken,
  revokeGoogleDriveToken,
  syncWithGoogleDrive,
  type DriveSyncProgress,
} from '../lib/googleDriveSync';

const LAST_SYNC_STORAGE_KEY = 'snaprecall_drive_last_sync';

export function useGoogleDrive() {
  const tokenRef = useRef<string | null>(null);
  const expiresAtRef = useRef<number>(0);

  const [isConnected, setIsConnected] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() => {
    try {
      const saved = window.localStorage.getItem(LAST_SYNC_STORAGE_KEY);
      return saved ? Number(saved) : null;
    } catch {
      return null;
    }
  });
  const [progress, setProgress] = useState<DriveSyncProgress>({
    phase: 'idle',
    message: '',
    uploaded: 0,
    downloaded: 0,
    total: 0,
  });

  const isConfigured = getGoogleClientId().length > 0;

  const ensureValidToken = useCallback(async (forceConsent = false): Promise<string> => {
    if (!forceConsent && tokenRef.current && Date.now() < expiresAtRef.current - 60_000) {
      return tokenRef.current;
    }
    const { accessToken, expiresAt } = await requestGoogleDriveToken(forceConsent ? 'consent' : '');
    tokenRef.current = accessToken;
    expiresAtRef.current = expiresAt;
    setIsConnected(true);
    return accessToken;
  }, []);

  const connectAndSync = useCallback(async () => {
    if (isSyncing) return;
    setError(null);
    setIsSyncing(true);
    setProgress({
      phase: 'connecting',
      message: 'Signing in with Google Drive…',
      uploaded: 0,
      downloaded: 0,
      total: 0,
    });

    try {
      const token = await ensureValidToken(!isConnected);
      await syncWithGoogleDrive(token, setProgress);
      const now = Date.now();
      setLastSyncedAt(now);
      try {
        window.localStorage.setItem(LAST_SYNC_STORAGE_KEY, String(now));
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Drive sync failed.';
      setError(msg);
      setProgress({
        phase: 'error',
        message: msg,
        uploaded: 0,
        downloaded: 0,
        total: 0,
      });
    } finally {
      setIsSyncing(false);
    }
  }, [ensureValidToken, isConnected, isSyncing]);

  const disconnect = useCallback(() => {
    if (tokenRef.current) {
      revokeGoogleDriveToken(tokenRef.current);
    }
    tokenRef.current = null;
    expiresAtRef.current = 0;
    setIsConnected(false);
    setError(null);
    setProgress({
      phase: 'idle',
      message: '',
      uploaded: 0,
      downloaded: 0,
      total: 0,
    });
  }, []);

  return {
    isConfigured,
    isConnected,
    isSyncing,
    lastSyncedAt,
    progress,
    error,
    connectAndSync,
    disconnect,
  };
}
