import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  getGeminiApiKey,
  isHdScanConfigured,
  setCustomGeminiApiKey,
} from '../../lib/geminiOcr';
import type { DriveSyncProgress } from '../../lib/googleDriveSync';

interface DriveSyncModalProps {
  open: boolean;
  onClose: () => void;
  isConfigured: boolean;
  isConnected: boolean;
  isSyncing: boolean;
  lastSyncedAt: number | null;
  progress: DriveSyncProgress;
  error: string | null;
  onConnectAndSync: () => void;
  onDisconnect: () => void;
  hdOcrEnabled: boolean;
  onToggleHdOcr: (enabled: boolean) => void;
}

export function DriveSyncModal({
  open,
  onClose,
  isConfigured,
  isConnected,
  isSyncing,
  lastSyncedAt,
  progress,
  error,
  onConnectAndSync,
  onDisconnect,
  hdOcrEnabled,
  onToggleHdOcr,
}: DriveSyncModalProps) {
  const [customKey, setCustomKey] = useState(() => getGeminiApiKey());
  const [savedKeyConfigured, setSavedKeyConfigured] = useState(() => isHdScanConfigured());
  const [keySaved, setKeySaved] = useState(false);

  if (!open) return null;

  const hasEnvGeminiKey = Boolean((import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim());
  const hdReady = hasEnvGeminiKey || savedKeyConfigured;

  const handleSaveKey = () => {
    setCustomGeminiApiKey(customKey);
    const configured = isHdScanConfigured();
    setSavedKeyConfigured(configured);
    if (!configured && !hasEnvGeminiKey && hdOcrEnabled) {
      onToggleHdOcr(false);
    }
    setKeySaved(true);
    window.setTimeout(() => setKeySaved(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/55 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-[#E2E8F0] rounded-[26px] shadow-2xl overflow-hidden text-[#0F172A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#E2E8F0] bg-[#F7F9FC] flex items-center justify-between">
          <div>
            <h2 className="font-serif-editorial text-2xl text-[#0F172A] leading-tight">
              Backup &amp; HD Scan
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              Optional extras — SnapRecall works locally on your device by default.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0] cursor-pointer transition"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9FC] p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0">
                  <Cloud className={`w-4 h-4 ${isConnected ? 'text-[#059669]' : 'text-[#0066FF]'}`} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">Google Drive Backup</h3>
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    Save a private copy of your screenshots in your own Google Drive so you can
                    access them on both your phone and computer.
                  </p>
                </div>
              </div>
              {isConnected && (
                <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] font-semibold text-[#059669]">
                  <CheckCircle2 className="w-3 h-3" /> Connected
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#475569] bg-white border border-[#E2E8F0] rounded-xl px-3 py-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#059669] shrink-0" />
              <span>
                Your screenshots stay in your own <strong className="text-[#0F172A]">SnapRecall Sync</strong> folder. SnapRecall never sees your other Drive files.
              </span>
            </div>

            {!isConfigured && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                Google Drive backup is not set up on this site yet.
              </p>
            )}

            {progress.phase !== 'idle' && (
              <div
                className={`text-xs rounded-xl px-3 py-2 border ${
                  progress.phase === 'error'
                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                    : progress.phase === 'done'
                      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#059669]'
                      : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#0052CC]'
                }`}
              >
                {progress.message}
              </div>
            )}

            {error && progress.phase !== 'error' && (
              <p className="text-xs text-[#DC2626]">{error}</p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onConnectAndSync}
                  disabled={isSyncing || !isConfigured}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0066FF] hover:bg-[#1A75FF] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  {isSyncing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  {isSyncing ? 'Syncing…' : isConnected ? 'Sync Now' : 'Connect Google Drive'}
                </button>

                {isConnected && (
                  <button
                    type="button"
                    onClick={onDisconnect}
                    disabled={isSyncing}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#FEF2F2] border border-[#E2E8F0] text-[#475569] hover:text-[#DC2626] text-xs font-medium transition cursor-pointer"
                  >
                    <CloudOff className="w-3.5 h-3.5" /> Disconnect
                  </button>
                )}
              </div>

              {lastSyncedAt && (
                <span className="text-[11px] text-[#64748B] tabular-nums">
                  Last sync: {new Date(lastSyncedAt).toLocaleTimeString()}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9FC] p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-[#0066FF]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">HD Text Scan</h3>
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    Reads tiny text, tables, app names, and Urdu clearly in ~2 seconds. Turn off
                    anytime to keep scanning offline.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={hdOcrEnabled}
                disabled={!hdReady && !hdOcrEnabled}
                onClick={() => onToggleHdOcr(!hdOcrEnabled)}
                className={`relative shrink-0 w-11 h-6 rounded-full transition cursor-pointer disabled:opacity-40 ${
                  hdOcrEnabled ? 'bg-[#0066FF]' : 'bg-[#CBD5E1]'
                }`}
                title="Automatically use HD Text Scan on new screenshots"
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    hdOcrEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {hasEnvGeminiKey ? (
              <p className="text-xs text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl px-3 py-2">
                HD Text Scan is ready! Turn the switch on above for new screenshots, or tap{' '}
                <strong>HD Scan</strong> on any open screenshot.
              </p>
            ) : (
              <div className="space-y-2">
                <label className="block text-[11px] font-medium text-[#475569]">
                  Optional personal AI key (saved only on this device):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    value={customKey}
                    onChange={(e) => setCustomKey(e.target.value)}
                    placeholder="Paste your free AI Studio key"
                    className="flex-1 rounded-full bg-white border border-[#E2E8F0] px-3.5 py-1.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0066FF]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveKey}
                    className="px-3.5 py-1.5 rounded-full bg-[#0066FF] hover:bg-[#1A75FF] text-white text-xs font-semibold cursor-pointer transition"
                  >
                    {keySaved ? 'Saved!' : 'Save'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
