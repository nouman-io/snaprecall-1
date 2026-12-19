import { Download } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import type { SearchMode } from '../../types/screenshot';
import { DEMO_CHAPTERS } from './demoData';
import './landingDemo.css';
import { LandingFooter } from './LandingFooter';
import { LandingSections } from './LandingSections';
import { SkyCloudBackdrop } from './SkyCloudBackdrop';
import { ScrollProductDemo, type ScrollToChapterFn } from './ScrollProductDemo';

interface Landing3DProps {
  onLaunch: () => void;
  onLaunchWithQuery: (query: string, mode?: SearchMode) => void;
  onOpenInstall?: () => void;
  showInstallButton?: boolean;
}

export default function Landing3D({
  onLaunch,
  onLaunchWithQuery,
  onOpenInstall,
  showInstallButton = false,
}: Landing3DProps) {
  const [activeChapter, setActiveChapter] = useState<0 | 1 | 2 | 3>(0);
  const jumpFnRef = useRef<ScrollToChapterFn | null>(null);

  const handleRegisterJump = useCallback((fn: ScrollToChapterFn) => {
    jumpFnRef.current = fn;
  }, []);

  const handleChapterChange = useCallback((index: 0 | 1 | 2 | 3) => {
    setActiveChapter(index);
  }, []);

  const handleJumpChapter = useCallback((index: 0 | 1 | 2 | 3) => {
    jumpFnRef.current?.(index);
  }, []);

  return (
    <div className="sr-landing-root relative min-h-screen bg-[#F7F9FC] text-[#0F172A] selection:bg-[#0066FF]/20 selection:text-[#0F172A] overflow-x-clip">
      {/* Static CSS sky fallback + live WebGL swirling cloud backdrop */}
      <div
        aria-hidden="true"
        className="sr-ambient-glow fixed inset-0 pointer-events-none z-0 overflow-hidden"
      />
      <SkyCloudBackdrop />

      {/* Centered Floating Matte White Rounded Navbar */}
      <header className="fixed top-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-4xl h-13 sm:h-14 px-2.5 sm:px-3.5 rounded-full bg-white border border-[#E2E8F0] shadow-[0_12px_32px_-16px_rgba(15,23,42,0.16)] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2 pl-1.5 shrink-0 cursor-pointer"
          aria-label="SnapRecall home"
        >
          <img src="/favicon.png" alt="" className="w-7 h-7 object-contain" />
          <span className="font-bold tracking-[-0.03em] text-[19px] sm:text-[21px] leading-none text-[#081736]">
            Snap<span className="text-[#0066FF]">Recall</span>
          </span>
        </button>

        {/* Synced Chapter Jump Pills */}
        <nav
          aria-label="Product demo chapters"
          className="hidden md:flex items-center gap-1 p-1 rounded-full bg-[#F1F5F9] border border-[#E2E8F0]"
        >
          {DEMO_CHAPTERS.map((chapter) => {
            const isActive = activeChapter === chapter.index;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => handleJumpChapter(chapter.index)}
                aria-current={isActive ? 'step' : undefined}
                className={`sr-press-btn px-3.5 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#0066FF] text-white font-semibold'
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-white'
                }`}
              >
                {chapter.shortLabel}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          {showInstallButton && onOpenInstall && (
            <button
              type="button"
              onClick={onOpenInstall}
              className="sr-press-btn inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#0066FF] hover:bg-[#0052CC] hover:shadow-[0_6px_16px_-6px_rgba(0,102,255,0.6)] text-white text-xs font-semibold cursor-pointer transition-all"
              aria-label="Install app"
            >
              <Download className="w-3.5 h-3.5 text-white" />
              <span>Install</span>
            </button>
          )}
        </div>
      </header>

      <main className="relative z-10">
        <ScrollProductDemo
          onLaunch={onLaunch}
          onChapterChange={handleChapterChange}
          onRegisterJump={handleRegisterJump}
        />

        <LandingSections
          onLaunch={onLaunch}
          onLaunchWithQuery={onLaunchWithQuery}
          onOpenInstall={onOpenInstall}
          showInstallButton={showInstallButton}
        />
      </main>

      <div className="relative z-10">
        <LandingFooter
          onLaunch={onLaunch}
          onLaunchWithQuery={onLaunchWithQuery}
          onOpenInstall={showInstallButton ? onOpenInstall : undefined}
          onJumpChapter={handleJumpChapter}
        />
      </div>
    </div>
  );
}
