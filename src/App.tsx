import { useLiveQuery } from 'dexie-react-hooks';
import {
  Clock,
  Cloud,
  CopyCheck,
  Cpu,
  Download,
  FolderOpen,
  Heart,
  ImagePlus,
  Layers,
  Loader2,
  Mic,
  RefreshCw,
  Search,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CollectionsView } from './components/collections/CollectionsView';
import { DuplicateStudio } from './components/duplicates/DuplicateStudio';
import { DriveSyncModal } from './components/layout/DriveSyncModal';
import { InstallAppModal } from './components/layout/InstallAppModal';
import { ScanModeSwitch } from './components/layout/ScanModeSwitch';
import { LightboxModal } from './components/lightbox/LightboxModal';
import { TimelineView } from './components/timeline/TimelineView';
import { db, deleteScreenshotsByIds, toggleFavorite } from './db/db';
import { useAIEngine } from './hooks/useAIEngine';
import { useGoogleDrive } from './hooks/useGoogleDrive';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useSearch } from './hooks/useSearch';
import { useVoiceSearch } from './hooks/useVoiceSearch';
import { generateDemoScreenshots } from './lib/demoGenerator';
import { isHdScanConfigured } from './lib/geminiOcr';
import {
  deleteAndroidGalleryImages,
  extractImagesFromDrop,
  isNativeAndroidApp,
  listAndroidGalleryBuckets,
  pickFolderFromDesktop,
  pickPhotosFromDevice,
  scanAndroidScreenshots,
  type GalleryBucket,
} from './lib/galleryAdapter';
import { COLLECTION_META_MAP, findDuplicateClusters } from './lib/intelligence';
import type { CollectionSlug, ScreenshotRecord, SearchMode } from './types/screenshot';

type AppTab = 'landing' | 'timeline' | 'favorites' | 'collections' | 'duplicates';

const Landing3D = lazy(() => import('./components/landing/Landing3D'));

const EXAMPLE_QUERIES = [
  'Wo black dashboard design with green buttons',
  'JazzCash payment 2500',
  'JavaScript wala error',
  'Hackathon registration deadline',
];

const APK_ONBOARDED_KEY = 'snaprecall_apk_onboarded_v1';

function playMicChime(starting: boolean) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(starting ? 587 : 740, now);
    osc.frequency.exponentialRampToValueAtTime(starting ? 880 : 520, now + 0.085);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
    osc.onended = () => void ctx.close();
  } catch {
    // Ignore audio errors when autoplay is blocked.
  }
}

export default function App() {
  const isNativeAndroid = isNativeAndroidApp();
  const [showSplash, setShowSplash] = useState(isNativeAndroid);
  const [splashStep, setSplashStep] = useState(1);
  const [showApkChooser, setShowApkChooser] = useState(() => {
    if (!isNativeAndroid) return false;
    try {
      return window.localStorage.getItem(APK_ONBOARDED_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [tab, setTab] = useState<AppTab>(() => (isNativeAndroid ? 'timeline' : 'landing'));
  const [query, setQuery] = useState('');
  const [searchMode, setSearchMode] = useState<SearchMode>('hybrid');
  const [activeCollection, setActiveCollection] = useState<CollectionSlug | 'all' | 'favorites'>(
    'all'
  );
  const [selectedScreenshotId, setSelectedScreenshotId] = useState<string | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [isScanningGallery, setIsScanningGallery] = useState(false);
  const [galleryScanNotice, setGalleryScanNotice] = useState<string | null>(null);
  const [folderPickerOpen, setFolderPickerOpen] = useState(false);
  const [galleryBuckets, setGalleryBuckets] = useState<GalleryBucket[]>([]);
  const [selectedBuckets, setSelectedBuckets] = useState<string[]>([]);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const noticeTimerRef = useRef<number | null>(null);

  const { platform, isInstalled, canNativeInstall, triggerNativeInstall } = usePwaInstall();
  const {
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
  } = useAIEngine();
  const drive = useGoogleDrive();

  const {
    isSupported: isVoiceSupported,
    isListening,
    error: voiceError,
    toggleListening,
  } = useVoiceSearch({
    onTranscript: (spoken) => {
      setQuery(spoken);
      if (tab === 'collections' || tab === 'duplicates') setTab('timeline');
    },
  });

  const isLanding = tab === 'landing';
  const allScreenshots = useLiveQuery(
    () => (isLanding ? [] : db.screenshots.orderBy('capturedAt').reverse().toArray()),
    [isLanding],
    []
  );

  const duplicateClusters = useMemo(
    () => (isLanding || indexing.active ? [] : findDuplicateClusters(allScreenshots)),
    [allScreenshots, isLanding, indexing.active]
  );

  const favoritesCount = useMemo(
    () => allScreenshots.filter((s) => s.isFavorite === 1).length,
    [allScreenshots]
  );

  const effectiveCollection = tab === 'favorites' ? 'favorites' : activeCollection;

  const { results, isSearching, totalCount, searchLatencyMs } = useSearch({
    screenshots: allScreenshots,
    query,
    mode: searchMode,
    collection: effectiveCollection,
    encodeText,
  });

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!showSplash) return;
    const stepTimer = window.setInterval(() => {
      setSplashStep((s) => (s >= 5 ? 1 : s + 1));
    }, 220);
    const t = window.setTimeout(() => setShowSplash(false), 1250);
    return () => {
      window.clearInterval(stepTimer);
      window.clearTimeout(t);
    };
  }, [showSplash]);

  useEffect(() => {
    if (tab !== 'landing' && modelProgress.stage === 'idle') {
      initModels();
    }
  }, [tab, modelProgress.stage, initModels]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        tab !== 'landing' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab]);

  const handlePickPhotos = useCallback(async () => {
    const files = await pickPhotosFromDevice();
    if (files.length > 0) await ingestFiles(files);
  }, [ingestFiles]);

  const handlePickFolder = useCallback(async () => {
    const files = await pickFolderFromDesktop();
    if (files.length > 0) await ingestFiles(files);
  }, [ingestFiles]);

  const showGalleryNotice = useCallback((msg: string) => {
    setGalleryScanNotice(msg);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      noticeTimerRef.current = null;
      setGalleryScanNotice(null);
    }, 4500);
  }, []);

  const syncSelectedBucketsInChunks = useCallback(
    async (bucketsToSync: string[], silent = false) => {
      if (isScanningGallery || bucketsToSync.length === 0) return;
      setIsScanningGallery(true);
      try {
        window.localStorage.setItem('snaprecall_sync_buckets', JSON.stringify(bucketsToSync));
      } catch {
        // Ignore storage error
      }

      try {
        let offset = 0;
        let hasMore = true;
        let totalAdded = 0;
        const CHUNK_SIZE = 40;

        while (hasMore) {
          const res = await scanAndroidScreenshots('all', CHUNK_SIZE, offset, bucketsToSync);
          if (res.items.length === 0) break;

          const { added } = await ingestFiles(res.items);
          totalAdded += added;
          offset += res.items.length;
          hasMore = res.hasMore;

          if (!silent && totalAdded > 0) {
            setGalleryScanNotice(`Imported ${totalAdded} screenshots — indexing in background…`);
          }
          // On silent auto-sync, only check the newest 15 items
          if (silent) break;
        }

        if (!silent) {
          showGalleryNotice(
            totalAdded > 0
              ? `Imported ${totalAdded} screenshots across ${bucketsToSync.length} folder(s).`
              : 'All screenshots in selected folders are already synced.'
          );
        } else if (totalAdded > 0) {
          showGalleryNotice(`Auto-synced ${totalAdded} new screenshot(s).`);
        }
      } catch (err) {
        if (!silent) {
          showGalleryNotice(
            err instanceof Error ? err.message : 'Please allow Photos permission to scan your gallery.'
          );
        }
      } finally {
        setIsScanningGallery(false);
      }
    },
    [ingestFiles, isScanningGallery, showGalleryNotice]
  );

  const handleScanAndroidGallery = useCallback(async () => {
    if (isScanningGallery) return;
    try {
      const buckets = await listAndroidGalleryBuckets();
      if (buckets.length === 0) {
        await syncSelectedBucketsInChunks(['Screenshots']);
        return;
      }

      let saved: string[] = [];
      try {
        const raw = window.localStorage.getItem('snaprecall_sync_buckets');
        if (raw) saved = JSON.parse(raw) as string[];
      } catch {
        saved = [];
      }

      const defaultSelected =
        saved.length > 0
          ? saved.filter((name) => buckets.some((b) => b.name === name))
          : buckets
              .filter((b) => b.name.toLowerCase().includes('screenshot'))
              .map((b) => b.name);

      setGalleryBuckets(buckets);
      setSelectedBuckets(defaultSelected.length > 0 ? defaultSelected : [buckets[0].name]);
      setFolderPickerOpen(true);
    } catch (err) {
      showGalleryNotice(
        err instanceof Error ? err.message : 'Please allow Photos permission to scan your gallery.'
      );
    }
  }, [isScanningGallery, showGalleryNotice, syncSelectedBucketsInChunks]);

  // Auto-sync newest screenshots when returning to the Android APK
  useEffect(() => {
    if (!isNativeAndroid) return;
    const onResume = () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const raw = window.localStorage.getItem('snaprecall_sync_buckets');
        const saved = raw ? (JSON.parse(raw) as string[]) : [];
        if (saved.length > 0) {
          void syncSelectedBucketsInChunks(saved, true);
        }
      } catch {
        // Ignore
      }
    };
    document.addEventListener('visibilitychange', onResume);
    return () => document.removeEventListener('visibilitychange', onResume);
  }, [isNativeAndroid, syncSelectedBucketsInChunks]);

  const handleLoadDemo = useCallback(async () => {
    setIsLoadingDemo(true);
    try {
      const demoFiles = await generateDemoScreenshots();
      await ingestFiles(demoFiles);
    } finally {
      setIsLoadingDemo(false);
    }
  }, [ingestFiles]);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);
      const files = extractImagesFromDrop(e.dataTransfer);
      if (files.length > 0) {
        if (tab === 'landing') setTab('timeline');
        await ingestFiles(files);
      }
    },
    [ingestFiles, tab]
  );

  const handleDeleteOne = useCallback(
    async (id: string) => {
      const target = allScreenshots.find((s) => s.id === id);
      await deleteScreenshotsByIds([id]);
      setSelectedScreenshotId((prev) => (prev === id ? null : prev));
      if (isNativeAndroid && target?.filename) {
        void deleteAndroidGalleryImages([target.filename]);
      }
    },
    [allScreenshots, isNativeAndroid]
  );

  const handleCleanDuplicates = useCallback(
    async (ids: string[]) => {
      const idSet = new Set(ids);
      const filenames = allScreenshots
        .filter((s) => idSet.has(s.id) && s.filename)
        .map((s) => s.filename);
      await deleteScreenshotsByIds(ids);
      if (isNativeAndroid && filenames.length > 0) {
        void deleteAndroidGalleryImages(filenames);
      }
    },
    [allScreenshots, isNativeAndroid]
  );

  const handleToggleFavorite = useCallback((id: string) => {
    void toggleFavorite(id);
  }, []);

  const handleOpenLightbox = useCallback((s: ScreenshotRecord) => {
    setSelectedScreenshotId(s.id);
  }, []);

  const liveSelectedScreenshot = useMemo(() => {
    if (!selectedScreenshotId) return null;
    return allScreenshots.find((s) => s.id === selectedScreenshotId) ?? null;
  }, [allScreenshots, selectedScreenshotId]);

  const handleSelectScanMode = useCallback(
    (enableHd: boolean) => {
      if (enableHd && !isHdScanConfigured()) {
        setDriveModalOpen(true);
        return;
      }
      setHdOcrEnabled(enableHd);
    },
    [setHdOcrEnabled]
  );

  // ---------------------------------------------------------------------------
  // APK-ONLY SPLASH SCREEN (Logo + Facebook-style bouncing loading dots)
  // ---------------------------------------------------------------------------
  if (showSplash) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-between py-16 px-6">
        <div />
        <div className="flex flex-col items-center gap-4">
          <img
            src="/logo-mark.jpg"
            alt="SnapRecall"
            className="w-24 h-24 rounded-3xl object-contain shadow-sm"
          />
          <span className="font-serif-editorial text-3xl text-[#0F172A]">
            Snap<span className="italic text-[#2563EB]">Recall</span>
          </span>
        </div>
        <div className="flex items-center gap-2.5 pb-4" aria-label="Loading">
          {[1, 2, 3, 4, 5].map((dot) => {
            const active = dot <= splashStep;
            return (
              <span
                key={dot}
                className={`w-2.5 h-2.5 rounded-full transition-all duration-150 ${
                  active ? 'bg-[#2563EB] scale-110' : 'bg-[#DBEAFE] scale-95'
                }`}
              />
            );
          })}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // APK-ONLY WELCOME CHOOSER (Real Screenshots vs Interactive Demo)
  // ---------------------------------------------------------------------------
  if (showApkChooser) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm bg-white rounded-[28px] border border-[#E2E8F0] p-7 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.16)] flex flex-col items-center text-center gap-6">
          <img
            src="/logo-full.jpg"
            alt="SnapRecall"
            className="w-52 h-auto object-contain"
          />

          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-[#0F172A]">
              Who are you?
            </h1>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Pick the mode that fits you best so you can jump straight in.
            </p>
          </div>

          <div className="w-full space-y-3 text-left">
            <button
              type="button"
              onClick={() => {
                try {
                  window.localStorage.setItem(APK_ONBOARDED_KEY, '1');
                } catch {
                  // Ignore storage errors
                }
                setIsDemoMode(true);
                setShowApkChooser(false);
                setTab('timeline');
                if (allScreenshots.length === 0) {
                  void handleLoadDemo();
                }
              }}
              className="w-full p-4 rounded-2xl border-2 border-[#0066FF] bg-[#EFF6FF] hover:bg-[#DBEAFE]/70 transition cursor-pointer space-y-1.5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F172A]">
                  <Sparkles className="w-4 h-4 text-[#0066FF]" />
                  Hackathon Judge / Tester
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#0066FF] text-white">
                  Recommended
                </span>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">
                No waiting for gallery indexing. Try instant search, OCR, smart collections &amp; dupes with pre-loaded screenshots.
              </p>
              <p className="text-xs font-semibold text-[#0066FF] pt-0.5">
                Start Instant Demo →
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                try {
                  window.localStorage.setItem(APK_ONBOARDED_KEY, '1');
                } catch {
                  // Ignore storage errors
                }
                setIsDemoMode(false);
                setShowApkChooser(false);
                setTab('timeline');
              }}
              className="w-full p-4 rounded-2xl border border-[#E2E8F0] bg-white hover:border-[#94A3B8] hover:bg-[#F8FAFC] transition cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F172A]">
                  <ImagePlus className="w-4 h-4 text-[#475569]" />
                  Real User
                </span>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Import and search your own phone screenshots privately on-device.
              </p>
              <p className="text-xs font-semibold text-[#0F172A] pt-0.5">
                Use My Real Screenshots →
              </p>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // LANDING VIEW
  // ---------------------------------------------------------------------------
  if (tab === 'landing') {
    return (
      <>
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#F7F9FC] text-[#0F172A] flex items-center justify-center gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin text-[#0066FF]" />
              Loading SnapRecall…
            </div>
          }
        >
          <Landing3D
            onLaunch={() => {
              window.scrollTo({ top: 0 });
              setTab('timeline');
            }}
            onLaunchWithQuery={(q, mode) => {
              window.scrollTo({ top: 0 });
              setQuery(q);
              if (mode) setSearchMode(mode);
              setTab('timeline');
            }}
            showInstallButton={!isInstalled}
            onOpenInstall={() => setInstallModalOpen(true)}
          />
        </Suspense>

        <InstallAppModal
          open={installModalOpen}
          onClose={() => setInstallModalOpen(false)}
          platform={platform}
          canNativeInstall={canNativeInstall}
          onTriggerNativeInstall={triggerNativeInstall}
        />
      </>
    );
  }

  // ---------------------------------------------------------------------------
  // MAIN WORKSPACE — UNIFIED LIGHT UI + BLUISH GLOW (Web, iOS PWA & Android APK)
  // ---------------------------------------------------------------------------
  const isSearchActive = query.trim().length > 0;

  return (
    <div
      className="min-h-screen bg-[#F7F9FC] text-[#0F172A] flex flex-col relative overflow-x-clip pb-28"
      onDragEnter={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        dragDepthRef.current += 1;
        if (dragDepthRef.current === 1) setIsDragging(true);
      }}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
      }}
      onDragLeave={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) setIsDragging(false);
      }}
      onDrop={handleDrop}
    >
      {/* Continuous bluish ambient glow behind workspace */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 70% 54% at 50% 24%, rgba(0,102,255,0.20) 0%, rgba(56,189,248,0.08) 40%, rgba(247,249,252,0) 74%), radial-gradient(ellipse 52% 40% at 80% 82%, rgba(0,102,255,0.12) 0%, rgba(247,249,252,0) 72%)',
        }}
      />

      {/* Full-screen Drag & Drop overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-white/90 backdrop-blur-sm border-4 border-dashed border-[#0066FF] flex flex-col items-center justify-center gap-3 pointer-events-none">
          <UploadCloud className="w-12 h-12 text-[#0066FF]" />
          <p className="font-serif-editorial text-3xl text-[#0F172A]">
            Drop screenshots to index locally
          </p>
          <p className="text-xs text-[#475569]">Processed on your device • No cloud uploads</p>
        </div>
      )}

      {/* Top Sticky Floating Matte White Rounded Header */}
      <div className="sticky top-0 z-30 pt-2.5 sm:pt-3 px-3 sm:px-6 pb-1.5">
        <header className="max-w-7xl mx-auto mt-2.5 sm:mt-0 rounded-[24px] sm:rounded-[28px] border border-[#E2E8F0] bg-white px-3.5 sm:px-5 py-2.5 sm:py-3 space-y-2.5 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.14)]">
        <div className="max-w-7xl mx-auto flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setTab('landing')}
            className="flex items-center gap-2 shrink-0 cursor-pointer order-1"
          >
            <img src="/logo-mark.jpg" alt="SnapRecall" className="w-7 h-7 rounded-lg object-contain" />
            <span className="font-bold tracking-[-0.03em] text-[19px] sm:text-[21px] leading-none text-[#081736]">
              Snap<span className="text-[#0066FF]">Recall</span>
            </span>
          </button>

          {/* Hybrid Search Bar — Full width on mobile (Row 2), inline on desktop */}
          <div className="w-full sm:flex-1 sm:max-w-2xl relative order-3 sm:order-2">
            <Search className="w-4 h-4 text-[#0066FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (tab === 'collections' || tab === 'duplicates') setTab('timeline');
              }}
              placeholder={
                isListening
                  ? 'Listening… speak what you remember'
                  : 'Search screenshots by words or visuals…'
              }
              className={`w-full rounded-full pl-10 pr-16 sm:pr-20 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none transition border ${
                isListening
                  ? 'bg-[#0066FF]/8 border-[#0066FF] ring-2 ring-[#0066FF]/20'
                  : 'bg-[#F7F9FC] border-[#E2E8F0] focus:border-[#0066FF] focus:bg-white focus:ring-2 focus:ring-[#0066FF]/15'
              }`}
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {voiceError && (
              <p className="absolute left-4 -bottom-5 text-[10.5px] text-[#DC2626] font-medium">
                {voiceError}
              </p>
            )}
          </div>

          {/* Right Add Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 order-2 sm:order-3">
            <button
              type="button"
              onClick={isNativeAndroid ? () => void handleScanAndroidGallery() : handlePickPhotos}
              disabled={isScanningGallery}
              title={
                isNativeAndroid
                  ? 'Scan your Android Screenshots folder automatically'
                  : 'Add screenshots from your device'
              }
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full bg-[#0066FF] hover:bg-[#1A75FF] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
            >
              {isScanningGallery ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ImagePlus className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {isNativeAndroid ? 'Scan Gallery' : 'Add Screenshots'}
              </span>
            </button>
            <button
              type="button"
              onClick={handlePickFolder}
              title="Select Local Folder"
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#E2E8F0] text-[#0F172A] text-xs font-medium transition cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#0066FF]" /> Folder
            </button>
            {totalCount > 0 && (
              <button
                type="button"
                onClick={() => void reindexAll()}
                disabled={indexing.active}
                title="Re-scan all screenshots with full top-to-bottom OCR + CLIP"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] text-xs font-medium transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${indexing.active ? 'animate-spin text-[#0066FF]' : ''}`} />
                Re-Scan
              </button>
            )}
            <button
              type="button"
              onClick={() => setDriveModalOpen(true)}
              title="Optional Google Drive Sync & HD AI Scan"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-medium transition cursor-pointer ${
                drive.isConnected
                  ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#059669] hover:bg-[#D1FAE5]'
                  : 'bg-[#F1F5F9] hover:bg-[#E2E8F0] border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {drive.isSyncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0066FF]" />
              ) : (
                <Cloud className={`w-3.5 h-3.5 ${drive.isConnected ? 'text-[#059669]' : 'text-[#0066FF]'}`} />
              )}
              <span className="hidden lg:inline">
                {drive.isConnected ? 'Drive Synced' : 'Drive Sync'}
              </span>
              {hdOcrEnabled && (
                <Sparkles className="w-3 h-3 text-[#0066FF]" aria-label="HD AI Scan enabled" />
              )}
            </button>
            {!isInstalled && !isNativeAndroid && (
              <button
                type="button"
                onClick={() => setInstallModalOpen(true)}
                title="Install SnapRecall on Android, iPhone, or Desktop"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] text-xs font-medium transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#0066FF]" />
                <span className="hidden lg:inline">Install</span>
              </button>
            )}
          </div>
        </div>

        {/* Second Row: Search Mode + AI Status */}
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          {/* Mode Pills & AI Engine Status */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex rounded-full bg-[#F1F5F9] border border-[#E2E8F0] p-0.5">
              {(['hybrid', 'visual', 'text'] as SearchMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSearchMode(m)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold capitalize transition cursor-pointer ${
                    searchMode === m
                      ? 'bg-white text-[#0066FF] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {m === 'hybrid' ? 'Hybrid' : m === 'visual' ? 'Visual (CLIP)' : 'Text (OCR)'}
                </button>
              ))}
            </div>

            {modelProgress.stage !== 'ready' && modelProgress.stage !== 'error' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7F9FC] border border-[#E2E8F0] text-[11px] font-medium text-[#475569]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0066FF]" />
                {modelProgress.stage === 'loading-ocr'
                  ? 'Loading OCR (~5MB)…'
                  : `Loading CLIP ${modelProgress.clipProgress}%`}
              </span>
            )}

            {isSearchActive && (
              <span className="text-[11px] font-medium text-[#475569] tabular-nums">
                {isSearching ? 'Encoding…' : `${searchLatencyMs} ms`}
              </span>
            )}
          </div>
        </div>
        </header>
      </div>

      {/* Compact live transcript pill above active voice mic */}
      {isListening && (
        <div className="fixed inset-x-0 bottom-[96px] z-40 flex justify-center px-4 pointer-events-none">
          <p className="max-w-sm truncate rounded-full bg-white/95 backdrop-blur-xl border border-[#BFDBFE] px-4 py-1.5 text-xs font-medium text-[#0F172A] shadow-[0_10px_28px_-10px_rgba(0,102,255,0.4)]">
            <span className="text-[#0066FF] font-semibold mr-1.5">Listening…</span>
            {query || 'Speak what you remember'}
          </p>
        </div>
      )}

      {/* Native Android Gallery Scan Notice */}
      {galleryScanNotice && (
        <div className="relative z-10 bg-[#ECFDF5] border-b border-[#A7F3D0] px-4 py-2 text-xs text-[#059669] text-center font-medium">
          {galleryScanNotice}
        </div>
      )}

      {/* Live Indexing Progress Bar */}
      {indexing.active && (
        <div className="relative z-10 bg-[#EFF6FF] border-b border-[#BFDBFE] px-4 py-2.5">
          <div className="max-w-3xl mx-auto space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
              <span className="truncate">
                Indexing locally ({indexing.completed}/{indexing.total}):{' '}
                <strong className="text-[#0F172A]">{indexing.currentFilename}</strong>
              </span>
              <span className="font-semibold text-[#0066FF] shrink-0 tabular-nums">
                {Math.min(100, Math.round((indexing.completed / Math.max(1, indexing.total)) * 100))}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-blue-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0066FF] to-cyan-500 transition-all duration-300"
                style={{
                  width: `${Math.max(4, Math.min(100, Math.round((indexing.completed / Math.max(1, indexing.total)) * 100)))}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Prominent Scan Mode Bar (Offline Scan <-> HD Scan) */}
      <div className="relative z-10 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-3 flex flex-wrap items-center justify-between gap-2">
        <ScanModeSwitch hdEnabled={hdOcrEnabled} onChange={handleSelectScanMode} />
      </div>

      {/* Active Collection Filter Chip & Example Query Chips */}
      <div className="relative z-10 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-3 space-y-2">
        {isDemoMode && totalCount > 0 && (tab === 'timeline' || tab === 'favorites') && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[11px] font-medium text-[#64748B] shrink-0">Try:</span>
            {EXAMPLE_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setQuery(sample)}
                className="shrink-0 text-[11.5px] px-3 py-1 rounded-full bg-white hover:bg-[#EFF3F9] border border-[#E2E8F0] hover:border-[#0066FF]/50 text-[#475569] hover:text-[#0F172A] transition cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>
        )}

        {activeCollection !== 'all' && activeCollection !== 'favorites' && tab === 'timeline' && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#475569]">Filtered by collection:</span>
            <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-[#0066FF]/12 border border-[#0066FF]/30 text-[#0052CC] font-semibold">
              {COLLECTION_META_MAP[activeCollection].label}
              <button
                type="button"
                onClick={() => setActiveCollection('all')}
                className="hover:text-[#0F172A] cursor-pointer"
                aria-label="Remove collection filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          </div>
        )}
      </div>

      {/* Main View Content */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4">
        {(tab === 'timeline' || tab === 'favorites') && (
          <TimelineView
            results={results}
            isSearchActive={isSearchActive}
            totalCount={totalCount}
            onOpenLightbox={handleOpenLightbox}
            onToggleFavorite={handleToggleFavorite}
            onDelete={(id) => void handleDeleteOne(id)}
            onPickPhotos={() => void handlePickPhotos()}
            onPickFolder={() => void handlePickFolder()}
            onScanAndroidGallery={isNativeAndroid ? () => void handleScanAndroidGallery() : undefined}
            isScanningGallery={isScanningGallery}
            onLoadDemo={() => void handleLoadDemo()}
            isLoadingDemo={isLoadingDemo}
          />
        )}

        {tab === 'collections' && (
          <CollectionsView
            screenshots={allScreenshots}
            onSelectCollection={(slug) => {
              setActiveCollection(slug);
              setTab('timeline');
            }}
          />
        )}

        {tab === 'duplicates' && (
          <DuplicateStudio
            clusters={duplicateClusters}
            onCleanCluster={(ids) => void handleCleanDuplicates(ids)}
            onOpenLightbox={handleOpenLightbox}
          />
        )}
      </main>

      {/* Floating Matte White Rounded Bottom Pill Navigation (Mobile + Desktop) with Raised Center Mic */}
      <nav
        aria-label="App navigation"
        className="fixed bottom-3.5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-28px)] max-w-md rounded-full bg-white/95 backdrop-blur-xl border border-[#CBD5E1]/70 px-2.5 py-1.5 grid grid-cols-5 items-center gap-0.5 shadow-[0_20px_48px_-14px_rgba(15,23,42,0.28)]"
        style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {(
          [
            { id: 'timeline', label: 'Timeline', icon: Clock },
            { id: 'favorites', label: 'Favorites', icon: Heart },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                if (item.id === 'timeline') setActiveCollection('all');
              }}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                active ? 'text-[#0066FF] bg-[#0066FF]/10' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}

        {/* Raised Center Voice Search Mic Button (WhatsApp-style lift & pulse when active) */}
        <div className="relative -mt-6 mx-auto flex items-center justify-center">
          {isListening && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute w-16 h-16 -translate-y-2 rounded-full bg-[#0066FF]/20 animate-ping"
            />
          )}
          <button
            type="button"
            onClick={() => {
              if (isVoiceSupported) {
                playMicChime(!isListening);
                toggleListening();
              } else {
                searchInputRef.current?.focus();
              }
            }}
            aria-label={isListening ? 'Stop voice search' : 'Search by voice'}
            title={isListening ? 'Stop listening' : 'Search by voice'}
            className={`relative z-10 w-14 h-14 rounded-full flex items-center justify-center border-4 border-[#F7F9FC] cursor-pointer transition-all duration-200 ease-out active:scale-95 ${
              isListening
                ? '-translate-y-2 scale-125 bg-[#0066FF] text-white shadow-[0_14px_30px_-6px_rgba(0,102,255,0.65)] ring-4 ring-[#0066FF]/20'
                : 'bg-[#0066FF] hover:bg-[#1A75FF] text-white shadow-[0_10px_28px_-6px_rgba(0,102,255,0.55)]'
            }`}
          >
            <Mic className="w-6 h-6" />
          </button>
        </div>

        {(
          [
            { id: 'collections', label: 'Albums', icon: Layers },
            { id: 'duplicates', label: 'Dupes', icon: CopyCheck },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                active ? 'text-[#0066FF] bg-[#0066FF]/10' : 'text-[#64748B]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Fullscreen Lightbox Modal */}
      {liveSelectedScreenshot && (
        <LightboxModal
          screenshot={liveSelectedScreenshot}
          allScreenshots={allScreenshots}
          onClose={() => setSelectedScreenshotId(null)}
          onSelect={handleOpenLightbox}
          onToggleFavorite={handleToggleFavorite}
          onDelete={(id) => void handleDeleteOne(id)}
          onReindex={(item) => reindexSingle(item)}
          isReindexing={indexing.active && indexing.currentId === liveSelectedScreenshot.id}
          onHdScan={async (item) => {
            await hdScanSingle(item);
          }}
        />
      )}

      {/* Optional Google Drive Sync & HD AI Scan Modal */}
      <DriveSyncModal
        open={driveModalOpen}
        onClose={() => setDriveModalOpen(false)}
        isConfigured={drive.isConfigured}
        isConnected={drive.isConnected}
        isSyncing={drive.isSyncing}
        lastSyncedAt={drive.lastSyncedAt}
        progress={drive.progress}
        error={drive.error}
        onConnectAndSync={() => void drive.connectAndSync()}
        onDisconnect={drive.disconnect}
        hdOcrEnabled={hdOcrEnabled}
        onToggleHdOcr={setHdOcrEnabled}
      />

      {/* Native Android Gallery Folders Picker Modal */}
      {folderPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setFolderPickerOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-[26px] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Choose Gallery Folders</h2>
                <p className="text-xs text-[#64748B]">
                  Select folders to import &amp; auto-sync in chunks of 40.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFolderPickerOpen(false)}
                className="p-1.5 rounded-full text-[#64748B] hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-[52vh] overflow-y-auto space-y-2">
              {galleryBuckets.map((bucket) => {
                const checked = selectedBuckets.includes(bucket.name);
                return (
                  <label
                    key={bucket.name}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border cursor-pointer transition ${
                      checked
                        ? 'bg-blue-50/70 border-[#0066FF]/40 text-[#0F172A]'
                        : 'bg-white border-[#E2E8F0] text-[#475569]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setSelectedBuckets((prev) =>
                            prev.includes(bucket.name)
                              ? prev.filter((b) => b !== bucket.name)
                              : [...prev, bucket.name]
                          );
                        }}
                        className="w-4 h-4 accent-[#0066FF] rounded"
                      />
                      <span className="text-sm font-medium truncate">{bucket.name}</span>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[#64748B]">
                      {bucket.count}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFolderPickerOpen(false)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={selectedBuckets.length === 0}
                onClick={() => {
                  const chosen = [...selectedBuckets];
                  setFolderPickerOpen(false);
                  void syncSelectedBucketsInChunks(chosen, false);
                }}
                className="px-5 py-2 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                Sync Selected ({selectedBuckets.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cross-Platform Install Modal */}
      <InstallAppModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        platform={platform}
        canNativeInstall={canNativeInstall}
        onTriggerNativeInstall={triggerNativeInstall}
      />
    </div>
  );
}
