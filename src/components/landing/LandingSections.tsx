import {
  ArrowRight,
  Code2,
  CopyCheck,
  Cpu,
  Download,
  Globe,
  HardDrive,
  Layers,
  Lock,
  Palette,
  Receipt,
  ScanText,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import type { SearchMode } from '../../types/screenshot';
import { AUDIENCE_PERSONAS, CAPABILITY_CARDS, PRIVACY_PILLARS } from './demoData';

interface LandingSectionsProps {
  onLaunch: () => void;
  onLaunchWithQuery: (query: string, mode?: SearchMode) => void;
  onOpenInstall?: () => void;
  showInstallButton?: boolean;
}

const PERSONA_ICONS = {
  developers: Code2,
  finance: Receipt,
  designers: Palette,
  students: Users,
} as const;

const CAPABILITY_ICONS = {
  hybrid: Sparkles,
  'dark-ocr': ScanText,
  collections: Layers,
  duplicates: CopyCheck,
} as const;

const PRIVACY_ICONS = [Cpu, HardDrive, Lock] as const;

export function LandingSections({
  onLaunch,
  onLaunchWithQuery,
  onOpenInstall,
  showInstallButton = false,
}: LandingSectionsProps) {
  return (
    <>
      <section
        id="who-its-for"
        className="scroll-mt-20 pt-8 sm:pt-14 pb-12 sm:pb-18 px-4 sm:px-6 lg:px-8 bg-transparent"
      >
        <div className="max-w-6xl mx-auto space-y-7 sm:space-y-9">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-serif-editorial text-4xl sm:text-[50px] leading-[1.03] tracking-[-0.02em] text-[#0F172A]">
              Built for people who <span className="italic text-[#0066FF]">live in screenshots.</span>
            </h2>
            <p className="text-sm sm:text-[15px] text-[#475569]">
              Stop scrolling. Search what you remember.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {AUDIENCE_PERSONAS.map((persona) => {
              const Icon = PERSONA_ICONS[persona.id];
              return (
                <article
                  key={persona.id}
                  className="sr-hover-lift rounded-2xl bg-white/95 hover:bg-white border border-[#E2E8F0] hover:border-[#0066FF]/50 p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-colors shadow-[0_10px_28px_-20px_rgba(15,23,42,0.12)]"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="w-9 h-9 rounded-xl bg-[#0066FF]/12 border border-[#0066FF]/25 flex items-center justify-center text-[#0066FF]">
                        <Icon className="w-4.5 h-4.5" />
                      </span>
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] text-[#475569]">
                        {persona.modeLabel}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-[#0F172A]">
                      {persona.title}
                    </h3>
                    <p className="text-sm text-[#475569] leading-snug">{persona.summary}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onLaunchWithQuery(persona.exampleQuery, persona.mode)}
                    className="sr-press-btn group flex items-center justify-between gap-3 w-full rounded-xl bg-[#F7F9FC] border border-[#E2E8F0] hover:border-[#0066FF]/50 px-3 py-2 text-left cursor-pointer"
                  >
                    <span className="text-xs text-[#0F172A] truncate">
                      &ldquo;{persona.exampleQuery}&rdquo;
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#0066FF] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="capabilities"
        className="scroll-mt-20 py-12 sm:py-18 px-4 sm:px-6 lg:px-8 bg-transparent"
      >
        <div className="max-w-6xl mx-auto space-y-7 sm:space-y-9">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-serif-editorial text-4xl sm:text-[50px] leading-[1.03] tracking-[-0.02em] text-[#0F172A]">
                Engineered for <span className="italic text-[#0066FF]">fast, private</span> recall.
              </h2>
              <p className="text-sm sm:text-[15px] text-[#475569]">
                Fast visual and text recall, right on your device.
              </p>
            </div>
            <button
              type="button"
              onClick={onLaunch}
              className="sr-press-btn shrink-0 self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#EFF3F9] border border-[#E2E8F0] text-sm font-medium text-[#0F172A] cursor-pointer shadow-[0_6px_18px_-12px_rgba(15,23,42,0.14)]"
            >
              Open Workspace <ArrowRight className="w-4 h-4 text-[#0066FF]" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
            {CAPABILITY_CARDS.map((card) => {
              const Icon = CAPABILITY_ICONS[card.id];
              return (
                <article
                  key={card.id}
                  className={`rounded-2xl bg-white/95 border border-[#E2E8F0] p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-[0_10px_28px_-20px_rgba(15,23,42,0.12)] ${
                    card.span === 'wide' ? 'md:col-span-2' : 'md:col-span-1'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#0066FF]/10 border border-[#0066FF]/20 flex items-center justify-center text-[#0066FF]">
                      <Icon className="w-4.5 h-4.5" />
                    </span>
                    <span className="text-[11px] font-medium text-[#64748B]">{card.badge}</span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-semibold text-[#0F172A] tracking-[-0.01em]">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[#475569] leading-snug max-w-xl">
                      {card.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="platforms"
        className="scroll-mt-20 py-12 sm:py-18 px-4 sm:px-6 lg:px-8 bg-transparent"
      >
        <div className="max-w-6xl mx-auto">
          <div className="rounded-3xl bg-white/95 border border-[#E2E8F0] p-5 sm:p-8 lg:p-10 space-y-8 shadow-[0_16px_44px_-24px_rgba(15,23,42,0.14)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-3.5">
                <h2 className="font-serif-editorial text-4xl sm:text-[48px] leading-[1.03] tracking-[-0.02em] text-[#0F172A]">
                  One clean interface on{' '}
                  <span className="italic text-[#0066FF]">Web, iOS, and Android.</span>
                </h2>
                <p className="text-sm sm:text-[15px] text-[#475569] max-w-xl">
                  Same light experience across Web, iOS, and Android.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onLaunch}
                    className="sr-press-btn inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0066FF] hover:bg-[#1A75FF] text-white text-sm font-semibold cursor-pointer shadow-[0_12px_28px_-10px_rgba(0,102,255,0.45)]"
                  >
                    Try It Now <ArrowRight className="w-4 h-4" />
                  </button>
                  {showInstallButton && onOpenInstall && (
                    <button
                      type="button"
                      onClick={onOpenInstall}
                      className="sr-press-btn inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#E2E8F0] text-[#0F172A] text-sm font-medium cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-[#0066FF]" /> Install on iOS / Android
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
                {[
                  {
                    icon: Globe,
                    title: 'Web & Desktop PWA',
                    note: 'Run instantly in any modern browser or install standalone.',
                  },
                  {
                    icon: Smartphone,
                    title: 'iPhone & iPad (iOS)',
                    note: 'Add to Home Screen with full-screen status bars.',
                  },
                  {
                    icon: Download,
                    title: 'Android Package (.apk)',
                    note: 'Capacitor-powered native shell with gallery scan support.',
                  },
                ].map((platform) => {
                  const Icon = platform.icon;
                  return (
                    <div
                      key={platform.title}
                      className="flex items-start gap-3 rounded-2xl bg-[#F7F9FC] border border-[#E2E8F0] p-4"
                    >
                      <span className="w-9 h-9 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#0066FF] shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F172A]">{platform.title}</p>
                        <p className="text-xs text-[#475569] leading-snug mt-0.5">{platform.note}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
              {PRIVACY_PILLARS.map((pillar, i) => {
                const Icon = PRIVACY_ICONS[i];
                return (
                  <div key={pillar.title} className="flex items-start gap-3">
                    <Icon className="w-4 h-4 text-[#0066FF] shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#0F172A]">{pillar.title}</p>
                      <p className="text-xs text-[#475569] leading-relaxed">{pillar.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
