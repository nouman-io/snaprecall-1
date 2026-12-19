import { FolderOpen, ImagePlus, Smartphone, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import type { ScreenshotRecord, SearchResult } from '../../types/screenshot';
import { ScreenshotCard } from './ScreenshotCard';

interface TimelineViewProps {
  results: SearchResult[];
  isSearchActive: boolean;
  totalCount: number;
  onOpenLightbox: (screenshot: ScreenshotRecord) => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
  onPickPhotos: () => void;
  onPickFolder: () => void;
  onScanAndroidGallery?: () => void;
  isScanningGallery?: boolean;
  onLoadDemo: () => void;
  isLoadingDemo: boolean;
}

function getDateGroupLabel(
  timestamp: number,
  startOfToday: number,
  startOfYesterday: number,
  startOfWeek: number
): string {
  if (timestamp >= startOfToday) return 'Today';
  if (timestamp >= startOfYesterday) return 'Yesterday';
  if (timestamp >= startOfWeek) return 'This Week';
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function TimelineView({
  results,
  isSearchActive,
  totalCount,
  onOpenLightbox,
  onToggleFavorite,
  onDelete,
  onPickPhotos,
  onPickFolder,
  onScanAndroidGallery,
  isScanningGallery = false,
  onLoadDemo,
  isLoadingDemo,
}: TimelineViewProps) {
  const grouped = useMemo(() => {
    if (isSearchActive) {
      return [{ label: `Top Matches (${results.length})`, items: results }];
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 24 * 3600 * 1000;
    const startOfWeek = startOfToday - 7 * 24 * 3600 * 1000;

    const map = new Map<string, SearchResult[]>();
    for (const item of results) {
      const label = getDateGroupLabel(
        item.screenshot.capturedAt,
        startOfToday,
        startOfYesterday,
        startOfWeek
      );
      const list = map.get(label);
      if (list) list.push(item);
      else map.set(label, [item]);
    }

    return Array.from(map.entries()).map(([label, items]) => ({ label, items }));
  }, [results, isSearchActive]);

  if (totalCount === 0) {
    return (
      <div className="rounded-[26px] border border-dashed border-[#CBD5E1] bg-white/95 p-8 sm:p-14 text-center max-w-2xl mx-auto my-8 space-y-6 shadow-[0_14px_36px_-22px_rgba(15,23,42,0.12)]">
        <div className="w-20 h-20 rounded-3xl bg-[#0066FF]/12 border border-[#0066FF]/25 flex items-center justify-center mx-auto text-[#0066FF]">
          <ImagePlus className="w-9 h-9" />
        </div>

        <div className="space-y-2">
          <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#0F172A]">
            Add screenshots to <span className="italic text-[#0066FF]">start searching</span>
          </h2>
          <p className="text-sm text-[#475569] max-w-md mx-auto leading-relaxed">
            On-device indexing. Your screenshots stay in local storage on your device — drag &amp;
            drop images anywhere or load our built-in demo pack to test immediately.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {onScanAndroidGallery && (
            <button
              type="button"
              onClick={onScanAndroidGallery}
              disabled={isScanningGallery}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0066FF] hover:bg-[#1A75FF] text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              <Smartphone className="w-4 h-4" />
              {isScanningGallery ? 'Scanning Phone Screenshots…' : 'Allow & Scan Phone Screenshots'}
            </button>
          )}

          <button
            type="button"
            onClick={onLoadDemo}
            disabled={isLoadingDemo}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0066FF] hover:bg-[#1A75FF] text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60 shadow-[0_10px_24px_-8px_rgba(0,102,255,0.45)]"
          >
            <Sparkles className="w-4 h-4" />
            {isLoadingDemo ? 'Generating Demo Pack…' : 'Try 1-Click Demo Pack (8 Screenshots)'}
          </button>

          <button
            type="button"
            onClick={onPickPhotos}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#E2E8F0] text-[#0F172A] font-medium text-sm transition cursor-pointer"
          >
            <ImagePlus className="w-4 h-4 text-[#0066FF]" /> Select Screenshots
          </button>

          <button
            type="button"
            onClick={onPickFolder}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-[#F1F5F9] border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] font-medium text-sm transition cursor-pointer"
          >
            <FolderOpen className="w-4 h-4" /> Select Folder
          </button>
        </div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="rounded-[22px] border border-[#E2E8F0] bg-white/95 p-10 text-center space-y-2 my-6 shadow-[0_10px_28px_-20px_rgba(15,23,42,0.1)]">
        <p className="text-[#0F172A] font-semibold">No matching screenshots found</p>
        <p className="text-xs text-[#475569]">
          Try switching between Hybrid, Visual (CLIP), and Text (OCR) modes or wait for background
          indexing to finish.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24 sm:pb-8">
      {grouped.map((group) => (
        <section key={group.label} className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
            <h3 className="font-serif-editorial text-2xl text-[#0F172A]">{group.label}</h3>
            <span className="text-xs font-medium text-[#64748B]">{group.items.length} items</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {group.items.map((item) => (
              <ScreenshotCard
                key={item.screenshot.id}
                result={item}
                isSearchActive={isSearchActive}
                onOpen={onOpenLightbox}
                onToggleFavorite={onToggleFavorite}
                onDelete={onDelete}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
