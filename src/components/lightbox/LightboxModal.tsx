import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  Link2,
  Maximize2,
  Minimize2,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useObjectUrl } from '../../hooks/useObjectUrl';
import { isNativeAndroidApp, shareAndroidImage, type ShareTarget } from '../../lib/galleryAdapter';
import { COLLECTION_META_MAP } from '../../lib/intelligence';
import { findVisuallySimilar } from '../../lib/searchEngine';
import type { ScreenshotRecord } from '../../types/screenshot';

interface LightboxModalProps {
  screenshot: ScreenshotRecord;
  allScreenshots: ScreenshotRecord[];
  onClose: () => void;
  onSelect: (screenshot: ScreenshotRecord) => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
  onReindex?: (screenshot: ScreenshotRecord) => void;
  isReindexing?: boolean;
  onHdScan?: (screenshot: ScreenshotRecord) => Promise<void>;
}

function SimilarThumb({
  item,
  score,
  onClick,
}: {
  item: ScreenshotRecord;
  score: number;
  onClick: () => void;
}) {
  const url = useObjectUrl(item.thumbBlob, item.id);
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative rounded-xl overflow-hidden border border-[#E2E8F0] hover:border-[#0066FF] aspect-square bg-[#F1F5F9] cursor-pointer group"
      title={`${item.filename} (${Math.round(score * 100)}% similar)`}
    >
      {url && <img src={url} alt={item.filename} className="w-full h-full object-contain p-0.5" />}
      <span className="absolute bottom-1 right-1 text-[10px] px-1.5 py-0.5 rounded-md bg-white/95 text-[#059669] font-semibold border border-[#A7F3D0] tabular-nums">
        {Math.round(score * 100)}%
      </span>
    </button>
  );
}

export function LightboxModal({
  screenshot,
  allScreenshots,
  onClose,
  onSelect,
  onToggleFavorite,
  onDelete,
  onReindex,
  isReindexing = false,
  onHdScan,
}: LightboxModalProps) {
  const displayUrl = useObjectUrl(screenshot.displayBlob, `display:${screenshot.id}`);
  const [copied, setCopied] = useState(false);
  const [showShareGrid, setShowShareGrid] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showOcrText, setShowOcrText] = useState(false);
  const [hdScanning, setHdScanning] = useState(false);
  const [hdError, setHdError] = useState<string | null>(null);

  useEffect(() => {
    setHdError(null);
    setCopied(false);
    setShareFeedback(null);
    setShowShareGrid(false);
  }, [screenshot.id]);

  const currentIndex = useMemo(
    () => allScreenshots.findIndex((s) => s.id === screenshot.id),
    [allScreenshots, screenshot.id]
  );

  const similarItems = useMemo(
    () => findVisuallySimilar(screenshot, allScreenshots, 4),
    [screenshot, allScreenshots]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) setIsFullscreen(false);
        else onClose();
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        onSelect(allScreenshots[currentIndex - 1]);
      } else if (
        e.key === 'ArrowRight' &&
        currentIndex >= 0 &&
        currentIndex < allScreenshots.length - 1
      ) {
        onSelect(allScreenshots[currentIndex + 1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [allScreenshots, currentIndex, isFullscreen, onClose, onSelect]);

  const handleCopyOcr = async () => {
    if (!screenshot.ocrText) return;
    try {
      await navigator.clipboard.writeText(screenshot.ocrText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleHdScan = async () => {
    if (!onHdScan || hdScanning) return;
    setHdError(null);
    setHdScanning(true);
    try {
      await onHdScan(screenshot);
    } catch (err) {
      setHdError(err instanceof Error ? err.message : 'HD Scan failed.');
    } finally {
      setHdScanning(false);
    }
  };

  const showTempFeedback = (msg: string) => {
    setShareFeedback(msg);
    window.setTimeout(() => setShareFeedback(null), 2000);
  };

  const handleShareTarget = async (target: ShareTarget | 'link') => {
    const ext = screenshot.displayBlob.type?.includes('png') ? 'png' : 'jpg';
    const filename = screenshot.filename || `SnapRecall.${ext}`;

    if (target === 'link') {
      try {
        if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
          await navigator.clipboard.write([
            new ClipboardItem({ [screenshot.displayBlob.type || 'image/png']: screenshot.displayBlob }),
          ]);
          showTempFeedback('Image copied!');
          return;
        }
      } catch {
        // Fallback below
      }
      if (isNativeAndroidApp()) {
        try {
          await shareAndroidImage(screenshot.displayBlob, filename, 'system');
          return;
        } catch {
          // Ignore
        }
      }
      try {
        await navigator.clipboard.writeText(screenshot.ocrText || filename);
        showTempFeedback('Copied!');
      } catch {
        // Ignore
      }
      return;
    }

    if (isNativeAndroidApp()) {
      try {
        await shareAndroidImage(screenshot.displayBlob, filename, target);
      } catch {
        showTempFeedback('Could not open app');
      }
      return;
    }

    try {
      const file = new File([screenshot.displayBlob], filename, {
        type: screenshot.displayBlob.type || 'image/jpeg',
      });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return;
      }
    } catch {
      return;
    }

    // Desktop web fallback: copy image if possible, otherwise download, and open web destination
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ [screenshot.displayBlob.type || 'image/png']: screenshot.displayBlob }),
        ]);
        showTempFeedback('Copied — paste in app!');
      } else if (displayUrl) {
        const a = document.createElement('a');
        a.href = displayUrl;
        a.download = filename;
        a.click();
        showTempFeedback('Downloaded!');
      }
    } catch {
      // Ignore clipboard errors
    }

    const webUrls: Record<Exclude<ShareTarget, 'system'>, string> = {
      whatsapp: 'https://web.whatsapp.com/',
      facebook: 'https://www.facebook.com/',
      instagram: 'https://www.instagram.com/',
      twitter: 'https://x.com/compose/post',
      chatgpt: 'https://chatgpt.com/',
      claude: 'https://claude.ai/new',
      gemini: 'https://gemini.google.com/app',
    };
    if (target !== 'system') {
      window.open(webUrls[target], '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 sm:bg-[#0F172A]/60 sm:backdrop-blur-md flex items-center justify-center p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full h-full sm:h-auto max-w-6xl sm:max-h-[92vh] bg-white sm:border sm:border-[#E2E8F0] rounded-none sm:rounded-[26px] overflow-hidden flex flex-col lg:flex-row shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`bg-black flex items-center justify-center overflow-hidden p-0 sm:p-2 ${
            isFullscreen
              ? 'fixed inset-0 z-[60] w-screen h-screen rounded-none'
              : 'relative flex-1 sm:h-auto lg:min-h-[75vh]'
          }`}
        >
          {displayUrl && (
            <img
              src={displayUrl}
              alt={screenshot.filename}
              className="w-full h-full max-h-full max-w-full object-contain"
            />
          )}

          <button
            type="button"
            onClick={onClose}
            className="sm:hidden absolute top-3 right-3 p-2 rounded-full bg-black/55 text-white backdrop-blur-sm cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {currentIndex > 0 && (
            <button
              type="button"
              onClick={() => onSelect(allScreenshots[currentIndex - 1])}
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 p-1.5 sm:p-2 rounded-full bg-white/75 backdrop-blur-sm border border-[#E2E8F0] text-[#0F172A] hover:bg-white cursor-pointer shadow-sm"
              aria-label="Previous screenshot"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}

          {currentIndex >= 0 && currentIndex < allScreenshots.length - 1 && (
            <button
              type="button"
              onClick={() => onSelect(allScreenshots[currentIndex + 1])}
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-1.5 sm:p-2 rounded-full bg-white/75 backdrop-blur-sm border border-[#E2E8F0] text-[#0F172A] hover:bg-white cursor-pointer shadow-sm"
              aria-label="Next screenshot"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}

          {/* YouTube-style fullscreen toggle */}
          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            className="absolute bottom-3 right-3 p-2 rounded-lg bg-black/55 hover:bg-black/75 backdrop-blur-sm text-white border border-white/15 cursor-pointer transition shadow-sm"
            aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
            title={isFullscreen ? 'Exit full screen' : 'Full screen'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" />
            ) : (
              <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />
            )}
          </button>
        </div>

        <aside className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-[#E2E8F0] bg-[#F7F9FC] p-5 flex flex-col gap-5 overflow-y-auto max-h-[45vh] lg:max-h-[92vh]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-semibold text-[#0F172A] text-sm truncate" title={screenshot.filename}>
                {screenshot.filename}
              </h3>
              <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
                {screenshot.width}×{screenshot.height} • {(screenshot.fileSize / 1024).toFixed(0)} KB •{' '}
                {new Date(screenshot.capturedAt).toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0] cursor-pointer transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavorite(screenshot.id)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full border text-xs font-medium cursor-pointer transition ${
                screenshot.isFavorite === 1
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                  : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:border-[#0066FF]/60'
              }`}
            >
              <Heart
                className="w-3.5 h-3.5"
                fill={screenshot.isFavorite === 1 ? 'currentColor' : 'none'}
              />
              {screenshot.isFavorite === 1 ? 'Favorited' : 'Favorite'}
            </button>

            <button
              type="button"
              onClick={() => setShowShareGrid((v) => !v)}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border text-xs font-medium cursor-pointer transition ${
                showShareGrid
                  ? 'bg-[#0066FF] border-[#0066FF] text-white shadow-sm'
                  : 'bg-white border-[#E2E8F0] text-[#0066FF] hover:border-[#0066FF]'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" /> Share
            </button>

            <button
              type="button"
              onClick={() => {
                onDelete(screenshot.id);
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#DC2626] hover:border-[#FECACA] text-xs font-medium cursor-pointer transition"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>

          {showShareGrid && (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-2.5 shadow-sm space-y-2">
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => void handleShareTarget('link')}
                  className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] hover:border-[#0066FF]/40 hover:bg-[#EFF6FF] transition cursor-pointer"
                >
                  <Link2 className="w-4 h-4 text-[#0066FF]" />
                  <span className="text-[11px] font-medium text-[#334155]">Link</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShareTarget('whatsapp')}
                  className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] hover:border-[#25D366]/50 hover:bg-[#F0FDF4] transition cursor-pointer"
                >
                  <span className="w-5 h-5 rounded-full bg-[#25D366] text-white flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current">
                      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.2 1.1-1.7 1.2-.5.1-1.1.1-1.8-.1a14 14 0 0 1-5.8-4.8c-.6-.8-1.4-2.1-1.4-3.3 0-1.2.6-1.8.9-2.1.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.4.6c-.2.2-.3.3-.1.6.2.3.8 1.3 1.8 2.1 1.2 1 2.2 1.4 2.5 1.5.3.2.5.1.7-.1l.8-.9c.2-.2.4-.2.7-.1l1.7.8c.2.1.4.2.5.4 0 .2 0 .8-.2 1.3z" />
                    </svg>
                  </span>
                  <span className="text-[11px] font-medium text-[#334155]">WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShareTarget('facebook')}
                  className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] hover:border-[#1877F2]/50 hover:bg-[#EFF6FF] transition cursor-pointer"
                >
                  <span className="w-5 h-5 rounded-full bg-[#1877F2] text-white flex items-center justify-center font-bold text-xs leading-none">
                    f
                  </span>
                  <span className="text-[11px] font-medium text-[#334155]">Facebook</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShareTarget('instagram')}
                  className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] hover:border-[#E1306C]/50 hover:bg-[#FDF2F8] transition cursor-pointer"
                >
                  <span className="w-5 h-5 rounded-md bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#515BD4] text-white flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none" strokeWidth="2.2">
                      <rect x="4" y="4" width="16" height="16" rx="4" />
                      <circle cx="12" cy="12" r="3.5" />
                      <circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" />
                    </svg>
                  </span>
                  <span className="text-[11px] font-medium text-[#334155]">Instagram</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShareTarget('twitter')}
                  className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] hover:border-[#0F172A]/40 hover:bg-[#F1F5F9] transition cursor-pointer"
                >
                  <span className="w-5 h-5 flex items-center justify-center text-[#0F172A] font-bold text-sm">
                    𝕏
                  </span>
                  <span className="text-[11px] font-medium text-[#334155]">Twitter</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShareTarget('chatgpt')}
                  className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] hover:border-[#10A37F]/50 hover:bg-[#ECFDF5] transition cursor-pointer"
                >
                  <span className="w-5 h-5 flex items-center justify-center text-[#10A37F]">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                      <path d="M21.5 11.1a5.4 5.4 0 0 0-.5-4.4 5.5 5.5 0 0 0-5.9-2.6A5.4 5.4 0 0 0 11 2.2a5.5 5.5 0 0 0-5.2 3.8 5.4 5.4 0 0 0-3.6 2.6 5.5 5.5 0 0 0 .7 6.4 5.4 5.4 0 0 0 .5 4.4 5.5 5.5 0 0 0 5.9 2.6 5.4 5.4 0 0 0 4.1 1.9 5.5 5.5 0 0 0 5.2-3.8 5.4 5.4 0 0 0 3.6-2.6 5.5 5.5 0 0 0-.7-6.4z" />
                    </svg>
                  </span>
                  <span className="text-[11px] font-medium text-[#334155]">ChatGPT</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShareTarget('claude')}
                  className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] hover:border-[#D97757]/50 hover:bg-[#FFF7ED] transition cursor-pointer"
                >
                  <span className="w-5 h-5 flex items-center justify-center text-[#D97757]">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                      <path d="M12 2l1.8 6.2L19.5 4l-3.8 5.6L22 12l-6.3 2.4 3.8 5.6-5.7-4.2L12 22l-1.8-6.2L4.5 20l3.8-5.6L2 12l6.3-2.4L4.5 4l5.7 4.2z" />
                    </svg>
                  </span>
                  <span className="text-[11px] font-medium text-[#334155]">Claude</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShareTarget('gemini')}
                  className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] hover:border-[#6366F1]/50 hover:bg-[#EEF2FF] transition cursor-pointer"
                >
                  <span className="w-5 h-5 flex items-center justify-center text-[#6366F1]">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                      <path d="M12 2c.7 5.2 4.8 9.3 10 10-5.2.7-9.3 4.8-10 10-.7-5.2-4.8-9.3-10-10 5.2-.7 9.3-4.8 10-10z" />
                    </svg>
                  </span>
                  <span className="text-[11px] font-medium text-[#334155]">Gemini</span>
                </button>
              </div>
              {shareFeedback && (
                <p className="text-[11px] text-center font-medium text-[#0066FF]">{shareFeedback}</p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Smart Collections
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#475569] font-mono">
                <span
                  className="w-3 h-3 rounded-full border border-[#CBD5E1]"
                  style={{ backgroundColor: screenshot.dominantColor }}
                />
                {screenshot.dominantColor}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {screenshot.collections.length > 0 ? (
                screenshot.collections.map((slug) => {
                  const meta = COLLECTION_META_MAP[slug];
                  return (
                    <span
                      key={slug}
                      className={`text-xs px-2.5 py-1 rounded-full border font-semibold ${meta.accentClass}`}
                    >
                      {meta.label}
                    </span>
                  );
                })
              ) : (
                <span className="text-xs text-[#64748B]">Uncategorized</span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowOcrText((v) => !v)}
                className="text-[11px] font-semibold text-[#64748B] hover:text-[#0F172A] uppercase tracking-wider cursor-pointer"
              >
                {showOcrText ? 'Hide Text ▴' : 'Text Actions ▾'}
              </button>
              <div className="flex items-center gap-2.5">
                {onHdScan && (
                  <button
                    type="button"
                    onClick={() => void handleHdScan()}
                    disabled={hdScanning || isReindexing}
                    title="Scan text in high detail"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0066FF]/10 hover:bg-[#0066FF]/20 border border-[#0066FF]/30 text-[11px] font-semibold text-[#0052CC] disabled:opacity-50 cursor-pointer transition"
                  >
                    <Sparkles className={`w-3 h-3 ${hdScanning ? 'animate-spin' : ''}`} />
                    {hdScanning ? 'Scanning…' : 'HD Scan'}
                  </button>
                )}
                {onReindex && (
                  <button
                    type="button"
                    onClick={() => onReindex(screenshot)}
                    disabled={isReindexing || hdScanning}
                    title="Scan again offline"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0066FF] disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${isReindexing ? 'animate-spin text-[#0066FF]' : ''}`} />
                    {isReindexing ? 'Scanning…' : 'Re-Scan'}
                  </button>
                )}
                {screenshot.ocrText && (
                  <button
                    type="button"
                    onClick={handleCopyOcr}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066FF] hover:text-[#1A75FF] cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied!' : 'Copy Text'}
                  </button>
                )}
              </div>
            </div>
            {hdError && (
              <p className="text-[11px] text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-2.5 py-1.5">
                {hdError}
              </p>
            )}
            {showOcrText && (
              <div className="rounded-2xl bg-white border border-[#E2E8F0] p-3.5 font-mono text-[11.5px] text-[#0F172A] max-h-64 overflow-y-auto whitespace-pre-wrap break-words leading-relaxed select-text">
                {screenshot.ocrText ||
                  (screenshot.status === 'pending' || isReindexing || hdScanning
                    ? 'Indexing in progress…'
                    : 'No readable text detected in this screenshot.')}
              </div>
            )}
          </div>

          {similarItems.length > 0 && (
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-[#0066FF]" /> Visually Similar
              </span>
              <div className="grid grid-cols-4 gap-2">
                {similarItems.map((sim) => (
                  <SimilarThumb
                    key={sim.screenshot.id}
                    item={sim.screenshot}
                    score={sim.visualScore}
                    onClick={() => onSelect(sim.screenshot)}
                  />
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
