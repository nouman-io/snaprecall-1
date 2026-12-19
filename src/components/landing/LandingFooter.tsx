import { ArrowUpRight } from 'lucide-react';
import type { SearchMode } from '../../types/screenshot';
import { DEMO_CHAPTERS } from './demoData';

interface LandingFooterProps {
  onLaunch: () => void;
  onLaunchWithQuery: (query: string, mode?: SearchMode) => void;
  onOpenInstall?: () => void;
  onJumpChapter: (index: 0 | 1 | 2 | 3) => void;
}

export function LandingFooter({
  onLaunch,
  onLaunchWithQuery,
  onOpenInstall,
  onJumpChapter,
}: LandingFooterProps) {
  const scrollToId = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer className="bg-transparent pt-14 sm:pt-20 pb-8 px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <div className="max-w-6xl mx-auto space-y-14 sm:space-y-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <img src="/favicon.png" alt="SnapRecall" className="w-8 h-8 object-contain" />
              <span className="font-bold tracking-[-0.03em] text-2xl sm:text-[26px] leading-none text-[#081736]">
                Snap<span className="text-[#0066FF]">Recall</span>
              </span>
            </div>
            <p className="text-sm text-[#475569] leading-relaxed max-w-xs">
              Visual and OCR screenshot search built to run privately on your device across Web,
              iOS, and Android.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
            <div className="space-y-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Demo
              </h3>
              <ul className="space-y-2.5 text-[#475569]">
                {DEMO_CHAPTERS.map((chapter) => (
                  <li key={chapter.id}>
                    <button
                      type="button"
                      onClick={() => onJumpChapter(chapter.index)}
                      className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                    >
                      {chapter.shortLabel} Chapter
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Product
              </h3>
              <ul className="space-y-2.5 text-[#475569]">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToId('who-its-for')}
                    className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                  >
                    Who It&apos;s For
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToId('capabilities')}
                    className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                  >
                    Capabilities
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToId('platforms')}
                    className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                  >
                    Privacy &amp; Platforms
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onLaunch}
                    className="inline-flex items-center gap-1 text-[#0066FF] hover:text-[#1A75FF] font-medium transition-colors cursor-pointer"
                  >
                    Open App <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Platforms
              </h3>
              <ul className="space-y-2.5 text-[#475569]">
                <li>
                  <button
                    type="button"
                    onClick={onLaunch}
                    className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                  >
                    Web Workspace
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => (onOpenInstall ? onOpenInstall() : scrollToId('platforms'))}
                    className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                  >
                    iOS Home Screen
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => (onOpenInstall ? onOpenInstall() : scrollToId('platforms'))}
                    className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                  >
                    Android (.apk)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToId('platforms')}
                    className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                  >
                    Local Storage Model
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                Use Cases
              </h3>
              <ul className="space-y-2.5 text-[#475569]">
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchWithQuery('Wo black dashboard design with green buttons', 'visual')
                    }
                    className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                  >
                    Dark UI Inspiration
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onLaunchWithQuery('JazzCash payment 2500', 'text')}
                    className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                  >
                    Payment Receipts
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onLaunchWithQuery('JavaScript wala error', 'hybrid')}
                    className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                  >
                    Code &amp; Console Errors
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onLaunchWithQuery('Hackathon registration deadline', 'hybrid')}
                    className="hover:text-[#0F172A] transition-colors cursor-pointer text-left"
                  >
                    Event Deadlines
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-4 select-none overflow-hidden">
          <p
            aria-hidden="true"
            className="font-bold text-[clamp(3.25rem,14.5vw,11.5rem)] leading-[0.9] tracking-[-0.04em] text-center text-[#081736]"
          >
            Snap<span className="text-[#0066FF]">Recall</span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B] pt-2">
          <span>© 2026 SnapRecall. Built for fast, private screenshot search.</span>
          <div className="flex items-center gap-4">
            <span>Web • iOS • Android</span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-[#475569] hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              Back to top
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
