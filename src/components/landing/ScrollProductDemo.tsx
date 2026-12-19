import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowRight,
  Clock,
  CopyCheck,
  Cpu,
  HardDrive,
  Heart,
  Layers,
  Lock,
  Mic,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEMO_CHAPTERS,
  DEMO_SCREENSHOTS,
  JAZZCASH_CARD_BOUNDS,
  JAZZCASH_RECEIPT_META,
  JS_ERROR_SAMPLE,
  PHONE_MIXED_GALLERY,
  PRIVACY_PILLARS,
  VISUAL_MATCH_ITEMS,
} from './demoData';
import { DemoScreenshotArtwork, JazzCashReceiptSvg, JsErrorArtwork } from './DemoScreenshotArtwork';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

export type ScrollToChapterFn = (chapterIndex: 0 | 1 | 2 | 3) => void;

interface ScrollProductDemoProps {
  onLaunch: () => void;
  onChapterChange?: (chapterIndex: 0 | 1 | 2 | 3) => void;
  onRegisterJump?: (fn: ScrollToChapterFn) => void;
}

const PRIVACY_ICONS = [Cpu, HardDrive, Lock] as const;

function getChapterFromProgress(progress: number): 0 | 1 | 2 | 3 {
  if (progress >= 0.75) return 3;
  if (progress >= 0.5) return 2;
  if (progress >= 0.25) return 1;
  return 0;
}

function sliceTypedText(text: string, ratio: number): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  return text.slice(0, Math.round(text.length * clamped));
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return reduced;
}

/**
 * Non-pinned accessible walkthrough shown strictly when `prefers-reduced-motion: reduce` is enabled.
 */
function ReducedMotionDemoFlow({
  onLaunch,
  onChapterChange,
  onRegisterJump,
}: ScrollProductDemoProps) {
  const sectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onChapterChange?.(0);
    onRegisterJump?.((index) => {
      const target = document.getElementById(`demo-chapter-${DEMO_CHAPTERS[index].id}`);
      target?.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
  }, [onChapterChange, onRegisterJump]);

  return (
    <div ref={sectionRef} className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-24 pb-16 space-y-10">
      <section id="demo-chapter-chaos" className="scroll-mt-24 space-y-5">
        <div className="space-y-3 text-center max-w-2xl mx-auto">
          <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.02] tracking-[-0.02em] text-[#0F172A]">
            Find any screenshot <span className="italic text-[#0066FF]">in seconds.</span>
          </h1>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {DEMO_CHAPTERS[0].subtitle}
          </p>
          <button
            type="button"
            onClick={onLaunch}
            className="sr-press-btn inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0066FF] hover:bg-[#1A75FF] text-white text-sm font-semibold cursor-pointer shadow-[0_10px_24px_-8px_rgba(0,102,255,0.45)]"
          >
            Try It Now <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-4 sm:p-5 space-y-3 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.12)]">
          <div className="flex items-center justify-between text-xs text-[#475569]">
            <span className="font-medium text-[#0F172A]">Unorganized capture history</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {DEMO_SCREENSHOTS.slice(0, 4).map((card) => (
              <div key={card.id} className="space-y-1.5 min-w-0">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl">
                  <DemoScreenshotArtwork variant={card.id} />
                </div>
                <p className="text-[11px] text-[#475569] truncate">{card.filename}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="demo-chapter-visual"
        className="scroll-mt-24 rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.12)]"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#0066FF]">Visual Search</p>
          <h2 className="font-serif-editorial text-3xl text-[#0F172A]">{DEMO_CHAPTERS[1].title}</h2>
          <p className="text-sm text-[#475569]">{DEMO_CHAPTERS[1].subtitle}</p>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F9FC] border border-[#E2E8F0] px-3.5 py-2.5">
          <span className="text-xs sm:text-sm text-[#0F172A] truncate">{DEMO_CHAPTERS[1].query}</span>
          <span className="shrink-0 text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#0066FF]/12 text-[#0066FF]">
            Visual
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {VISUAL_MATCH_ITEMS.map((item) => (
            <div key={item.id} className="rounded-xl bg-[#F7F9FC] border border-[#E2E8F0] p-2.5 space-y-2">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-lg">
                <DemoScreenshotArtwork variant={item.id} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#0F172A] truncate">{item.filename}</span>
                <span className="shrink-0 text-[10px] font-semibold text-[#059669] tabular-nums">
                  {item.visualScore}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        id="demo-chapter-ocr"
        className="scroll-mt-24 rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.12)]"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#0066FF]">OCR Search</p>
          <h2 className="font-serif-editorial text-3xl text-[#0F172A]">{DEMO_CHAPTERS[2].title}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          <div className="sm:col-span-5 flex justify-center">
            <div className="w-full max-w-[230px] rounded-2xl bg-[#F7F9FC] border border-[#E2E8F0] p-2.5">
              <JazzCashReceiptSvg withOcrOverlays alwaysShowHighlights className="w-full h-auto" />
            </div>
          </div>
          <div className="sm:col-span-7 rounded-xl bg-[#F7F9FC] border border-[#E2E8F0] divide-y divide-[#E2E8F0]">
            {JAZZCASH_RECEIPT_META.map((row) => (
              <div key={row.label} className="px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-xs text-[#475569]">{row.label}</span>
                <span
                  className={`text-sm font-semibold tabular-nums ${
                    row.highlighted === 'amount'
                      ? 'text-[#0066FF]'
                      : row.highlighted === 'tid'
                        ? 'text-[#059669] font-mono'
                        : 'text-[#0F172A]'
                  }`}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="demo-chapter-hybrid"
        className="scroll-mt-24 rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.12)]"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#0066FF]">Hybrid Search</p>
          <h2 className="font-serif-editorial text-3xl text-[#0F172A]">{DEMO_CHAPTERS[3].title}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-7">
            <JsErrorArtwork expanded />
          </div>
          <div className="md:col-span-5 space-y-3">
            <div className="rounded-xl bg-[#F7F9FC] border border-[#E2E8F0] p-4 space-y-2.5">
              {PRIVACY_PILLARS.map((pillar, i) => {
                const Icon = PRIVACY_ICONS[i];
                return (
                  <div key={pillar.title} className="flex items-start gap-2.5">
                    <Icon className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-[#0F172A]">{pillar.title}</p>
                      <p className="text-[11.5px] text-[#475569]">{pillar.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onLaunch}
              className="sr-press-btn w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#0066FF] hover:bg-[#1A75FF] text-white text-sm font-semibold cursor-pointer shadow-[0_10px_24px_-8px_rgba(0,102,255,0.45)]"
            >
              Try It Now <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

/**
 * Scroll-scrubbed 3D product demonstration inside a Titanium iPhone 16 Pro frame.
 * Sized exclusively with `svh` / `aspect-ratio` + `ignoreMobileResize: true` so Chrome Android
 * toolbar show/hide never stretches the phone mockup or shifts ScrollTrigger pin positions.
 */
function InteractivePhoneScrollDemo({
  onLaunch,
  onChapterChange,
  onRegisterJump,
}: ScrollProductDemoProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cloudTiltRef = useRef<HTMLDivElement | null>(null);

  const queryTextRef = useRef<HTMLSpanElement | null>(null);
  const placeholderRef = useRef<HTMLSpanElement | null>(null);
  const caretRef = useRef<HTMLSpanElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const topProgressFillRef = useRef<HTMLDivElement | null>(null);
  const modePillRef = useRef<HTMLSpanElement | null>(null);

  const activeChapterRef = useRef<0 | 1 | 2 | 3>(0);
  const progressRef = useRef(0);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const tiltXToRef = useRef<((v: number) => void) | null>(null);
  const tiltYToRef = useRef<((v: number) => void) | null>(null);

  // Store callback props in refs so the single GSAP setup effect keeps stable [] deps.
  const onChapterChangeRef = useRef(onChapterChange);
  const onRegisterJumpRef = useRef(onRegisterJump);
  onChapterChangeRef.current = onChapterChange;
  onRegisterJumpRef.current = onRegisterJump;

  const isMountedRef = useRef(true);
  const [activeChapter, setActiveChapter] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    isMountedRef.current = true;
    const stageEl = stageRef.current;
    if (!stageEl) return;

    let disposed = false;
    const mm = gsap.matchMedia();

    const buildTimeline = (isDesktop: boolean) => {
      if (isDesktop && cloudTiltRef.current) {
        gsap.set(cloudTiltRef.current, { transformPerspective: 1400 });
        tiltYToRef.current = gsap.quickTo(cloudTiltRef.current, 'rotateY', {
          duration: 0.55,
          ease: 'power2.out',
        });
        tiltXToRef.current = gsap.quickTo(cloudTiltRef.current, 'rotateX', {
          duration: 0.55,
          ease: 'power2.out',
        });
      }

      const q = gsap.utils.selector(stageEl);
      const allChaosCards = q('.chaos-card') as HTMLElement[];
      const activeCards = allChaosCards.filter((card) =>
        isDesktop ? true : card.dataset.mobileCloud === '1'
      );

      // Seed 3D positions using static CSS viewport units (vw / svh) — zero innerHeight reads.
      activeCards.forEach((card) => {
        const id = card.dataset.cardId;
        const item = DEMO_SCREENSHOTS.find((s) => s.id === id);
        if (!item) return;

        if (isDesktop) {
          gsap.set(card, {
            x: `${item.cloud.xVw}vw`,
            y: `${item.cloud.yVh}svh`,
            z: item.cloud.z,
            rotationX: item.cloud.rotX,
            rotationY: item.cloud.rotY,
            rotationZ: item.cloud.rotZ,
            scale: item.cloud.scale,
            autoAlpha: item.cloud.opacity,
            transformPerspective: 1200,
          });
        } else if (item.mobileCloud) {
          gsap.set(card, {
            x: `${item.mobileCloud.xVw}vw`,
            y: `${item.mobileCloud.yVh}svh`,
            z: item.mobileCloud.z,
            rotationX: 0,
            rotationY: 0,
            rotationZ: item.mobileCloud.rotZ,
            scale: item.mobileCloud.scale,
            autoAlpha: item.mobileCloud.opacity,
            transformPerspective: 900,
          });
        }
      });

      gsap.set(q('.phone-stage-wrap'), { autoAlpha: 0, scale: 0.92, y: 26 });
      gsap.set(q('.desktop-context-panel'), { autoAlpha: 0, x: 24 });
      gsap.set(q('.mobile-chapter-bar'), { autoAlpha: 0, y: -10 });

      gsap.set(q('.layer-phone-grid'), { autoAlpha: 1, scale: 1 });
      gsap.set(q('.layer-visual'), { autoAlpha: 0, y: 14 });
      gsap.set(q('.visual-result-card'), { autoAlpha: 0, y: 16, scale: 0.96 });

      gsap.set(q('.layer-ocr'), { autoAlpha: 0, y: 16, scale: 0.96 });
      gsap.set(q('.ocr-scan-beam'), { autoAlpha: 0, y: -96 });
      gsap.set(q('.ocr-highlight-amount'), { autoAlpha: 0, scale: 0.95 });
      gsap.set(q('.ocr-highlight-tid'), { autoAlpha: 0, scale: 0.95 });
      gsap.set(q('.ocr-receipt-frame'), { scale: 1, transformOrigin: 'center center' });
      gsap.set(q('.ocr-bottom-chip'), { autoAlpha: 0, y: 10 });

      gsap.set(q('.layer-hybrid'), { autoAlpha: 0, y: 16, scale: 0.96 });
      gsap.set(q('.hybrid-item'), { autoAlpha: 0, y: 10 });
      gsap.set(q('.hybrid-cta'), { autoAlpha: 0, y: 12, scale: 0.97 });

      const applyDomProgress = (p: number) => {
        progressRef.current = p;

        const barTransform = `scaleX(${Math.max(0.02, p)})`;
        if (progressFillRef.current) progressFillRef.current.style.transform = barTransform;
        if (topProgressFillRef.current) topProgressFillRef.current.style.transform = barTransform;

        if (isDesktop && p > 0.14 && tiltXToRef.current && tiltYToRef.current) {
          tiltXToRef.current(0);
          tiltYToRef.current(0);
        }

        let typed = '';
        let showCaret = false;
        let modeText = 'Hybrid';

        if (p < 0.25) {
          typed = '';
          showCaret = false;
          modeText = 'Hybrid';
        } else if (p < 0.5) {
          typed = sliceTypedText(DEMO_CHAPTERS[1].query, (p - 0.26) / 0.11);
          showCaret = p >= 0.26 && p <= 0.42;
          modeText = DEMO_CHAPTERS[1].modeLabel;
        } else if (p < 0.75) {
          typed = sliceTypedText(DEMO_CHAPTERS[2].query, (p - 0.51) / 0.08);
          showCaret = p >= 0.51 && p <= 0.64;
          modeText = DEMO_CHAPTERS[2].modeLabel;
        } else {
          typed = sliceTypedText(DEMO_CHAPTERS[3].query, (p - 0.76) / 0.07);
          showCaret = p >= 0.76 && p <= 0.88;
          modeText = DEMO_CHAPTERS[3].modeLabel;
        }

        if (queryTextRef.current) queryTextRef.current.textContent = typed;
        if (placeholderRef.current) {
          placeholderRef.current.style.opacity = typed.length > 0 ? '0' : '1';
        }
        if (caretRef.current) {
          const active = showCaret && typed.length > 0;
          caretRef.current.style.visibility = active ? 'visible' : 'hidden';
          caretRef.current.style.opacity = active ? '1' : '0';
        }
        if (modePillRef.current) modePillRef.current.textContent = modeText;

        const nextChapter = getChapterFromProgress(p);
        if (nextChapter !== activeChapterRef.current) {
          activeChapterRef.current = nextChapter;
          setActiveChapter(nextChapter);
          onChapterChangeRef.current?.(nextChapter);
        }
      };

      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: {
          trigger: stageEl,
          start: 'top top',
          end: isDesktop ? '+=380%' : '+=300%',
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          scrub: isDesktop ? 0.55 : 0.45,
          onUpdate: (self) => applyDomProgress(self.progress),
          onRefresh: (self) => applyDomProgress(self.progress),
        },
      });

      scrollTriggerRef.current = tl.scrollTrigger ?? null;
      applyDomProgress(tl.scrollTrigger?.progress ?? 0);

      tl.addLabel('chaos', 0);
      tl.addLabel('visual', 25);
      tl.addLabel('ocr', 50);
      tl.addLabel('hybrid', 75);
      tl.to({}, { duration: 100, ease: 'none' }, 0);

      // CHAPTER 1 (0 -> 25): 3D Cloud converges into iPhone Frame
      tl.to(
        q('.chaos-cloud-drift'),
        { y: isDesktop ? -12 : -8, duration: 11, ease: 'sine.inOut' },
        0
      );

      tl.to(
        q('.chaos-headline'),
        { y: -32, autoAlpha: 0, duration: 8, ease: 'power2.in' },
        11
      );

      activeCards.forEach((card, i) => {
        tl.to(
          card,
          {
            x: 0,
            y: 0,
            z: 0,
            rotationX: 0,
            rotationY: 0,
            rotationZ: 0,
            scale: 0.36,
            autoAlpha: 0,
            duration: 9.5,
            ease: 'power3.inOut',
          },
          12 + i * 0.28
        );
      });

      tl.to(
        q('.phone-stage-wrap'),
        { autoAlpha: 1, scale: 1, y: 0, duration: 8.5, ease: 'power3.out' },
        16
      );

      if (isDesktop) {
        tl.to(
          q('.desktop-context-panel'),
          { autoAlpha: 1, x: 0, duration: 7.5, ease: 'power3.out' },
          18
        );
      } else {
        tl.to(
          q('.mobile-chapter-bar'),
          { autoAlpha: 1, y: 0, duration: 6, ease: 'power2.out' },
          18
        );
      }

      // CHAPTER 2 (25 -> 50): Visual Search inside iPhone Screen
      tl.to(
        q('.layer-phone-grid'),
        { autoAlpha: 0, scale: 0.94, duration: 5.5, ease: 'power2.inOut' },
        31
      );

      tl.to(
        q('.layer-visual'),
        { autoAlpha: 1, y: 0, duration: 5, ease: 'power2.out' },
        33
      );

      tl.to(
        q('.visual-result-card'),
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 6,
          stagger: 1.5,
          ease: 'power3.out',
        },
        34
      );

      tl.to(
        q('.layer-visual'),
        { autoAlpha: 0, scale: 0.96, duration: 4.5, ease: 'power2.in' },
        48
      );

      // CHAPTER 3 (50 -> 75): OCR Search on JazzCash Receipt
      tl.to(
        q('.layer-ocr'),
        { autoAlpha: 1, y: 0, scale: 1, duration: 6, ease: 'power3.out' },
        52
      );

      tl.to(q('.ocr-scan-beam'), { autoAlpha: 1, duration: 1.5, ease: 'power1.out' }, 58);
      tl.to(
        q('.ocr-scan-beam'),
        { y: JAZZCASH_CARD_BOUNDS.height - 8, duration: 7, ease: 'none' },
        58
      );
      tl.to(q('.ocr-scan-beam'), { autoAlpha: 0, duration: 1.6, ease: 'power1.in' }, 64.5);

      tl.to(q('.ocr-highlight-amount'), { autoAlpha: 1, scale: 1, duration: 4, ease: 'power2.out' }, 61);
      tl.to(q('.ocr-highlight-tid'), { autoAlpha: 1, scale: 1, duration: 4, ease: 'power2.out' }, 63);
      tl.to(q('.ocr-receipt-frame'), { scale: 1.045, duration: 5.5, ease: 'power2.out' }, 63);
      tl.to(q('.ocr-bottom-chip'), { autoAlpha: 1, y: 0, duration: 4.5, ease: 'power2.out' }, 64);

      tl.to(
        q('.layer-ocr'),
        { autoAlpha: 0, scale: 0.96, duration: 4.5, ease: 'power2.in' },
        73
      );

      // CHAPTER 4 (75 -> 100): Hybrid Search + Privacy + Try It Now
      tl.to(
        q('.layer-hybrid'),
        { autoAlpha: 1, y: 0, scale: 1, duration: 6.5, ease: 'power3.out' },
        77
      );

      tl.to(
        q('.hybrid-item'),
        { autoAlpha: 1, y: 0, duration: 4.5, stagger: 1.1, ease: 'power2.out' },
        81
      );

      tl.to(
        q('.hybrid-cta'),
        { autoAlpha: 1, y: 0, scale: 1, duration: 5, ease: 'power3.out' },
        85
      );

      onRegisterJumpRef.current?.((index) => {
        const st = scrollTriggerRef.current;
        if (!st) return;
        const targetY = st.start + (st.end - st.start) * DEMO_CHAPTERS[index].jumpProgress;
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      });

      return () => {
        scrollTriggerRef.current = null;
        tiltXToRef.current = null;
        tiltYToRef.current = null;
      };
    };

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () =>
      buildTimeline(true)
    );
    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () =>
      buildTimeline(false)
    );

    // Refresh ScrollTrigger ONLY on load, fonts ready, and orientationchange (never resize).
    const safeRefresh = () => {
      if (!disposed) ScrollTrigger.refresh();
    };
    window.addEventListener('load', safeRefresh);
    window.addEventListener('orientationchange', safeRefresh);
    if (document.fonts?.ready) {
      void document.fonts.ready.then(safeRefresh);
    }

    return () => {
      disposed = true;
      isMountedRef.current = false;
      window.removeEventListener('load', safeRefresh);
      window.removeEventListener('orientationchange', safeRefresh);
      mm.revert();
    };
  }, []);

  // Context-safe pointer tilt handlers (no-op cleanly after unmount).
  const handlePointerMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMountedRef.current) return;
    if (progressRef.current > 0.14 || !tiltXToRef.current || !tiltYToRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    tiltYToRef.current(nx * 6);
    tiltXToRef.current(-ny * 4);
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (!isMountedRef.current) return;
    tiltXToRef.current?.(0);
    tiltYToRef.current?.(0);
  }, []);

  const currentChapterMeta = DEMO_CHAPTERS[activeChapter];
  const chapterTitle = currentChapterMeta.title;
  const [typedLen, setTypedLen] = useState(chapterTitle.length);

  // Fast typewriter reveal each time the active chapter changes
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTypedLen(chapterTitle.length);
      return;
    }
    setTypedLen(0);
    const id = window.setInterval(() => {
      setTypedLen((prev) => {
        if (prev >= chapterTitle.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 1;
      });
    }, 22);
    return () => window.clearInterval(id);
  }, [chapterTitle]);

  const isTypingTitle = typedLen < chapterTitle.length;

  return (
    <section
      ref={stageRef}
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      aria-label="SnapRecall interactive mobile scroll demonstration"
      className="sr-pinned-stage relative w-full overflow-clip select-none"
    >
      {/* ===================================================================
          CHAPTER 1: 3D SCREENSHOT CLOUD (6 cards mobile, 10 cards desktop)
      =================================================================== */}
      <div className="sr-perspective absolute inset-0 pt-14 lg:pt-0 pointer-events-none">
        <div
          ref={cloudTiltRef}
          className="sr-preserve-3d absolute inset-0 flex items-center justify-center"
        >
          <div className="chaos-cloud-drift sr-preserve-3d absolute inset-0 flex items-center justify-center">
            {DEMO_SCREENSHOTS.map((card) => {
              const hasMobile = Boolean(card.mobileCloud);
              return (
                <div
                  key={card.id}
                  data-card-id={card.id}
                  data-mobile-cloud={hasMobile ? '1' : '0'}
                  className={`chaos-card absolute shadow-[0_20px_44px_-16px_rgba(15,23,42,0.26)] rounded-xl overflow-hidden ${
                    hasMobile ? 'flex' : 'hidden lg:flex'
                  } ${
                    card.aspect === 'portrait'
                      ? 'w-[92px] h-[148px] sm:w-[116px] sm:h-[188px] lg:w-[132px] lg:h-[214px]'
                      : 'w-[144px] h-[94px] sm:w-[180px] sm:h-[116px] lg:w-[208px] lg:h-[134px]'
                  }`}
                >
                  <DemoScreenshotArtwork variant={card.id} />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Center Editorial Hero Headline (fades out as cards converge into iPhone) */}
      <div className="chaos-headline relative z-10 h-full flex flex-col items-center justify-center text-center px-6 pt-12 lg:pt-6 pointer-events-none">
        <div aria-hidden="true" className="sr-dot-grid absolute inset-0 -z-10 pointer-events-none" />
        <div className="max-w-xl space-y-3.5 sm:space-y-4">
          <h1 className="font-serif-editorial text-[clamp(2.25rem,10vw,3rem)] sm:text-[60px] lg:text-[74px] leading-[0.97] tracking-[-0.02em] text-[#0F172A]">
            Find any screenshot
            <br />
            <span className="italic sr-gradient-shimmer bg-gradient-to-r from-[#0066FF] via-[#0EA5E9] to-[#6366F1] bg-clip-text text-transparent pr-1.5">
              in seconds.
            </span>
          </h1>
          <p className="text-[14px] sm:text-[15px] lg:text-[16px] text-[#475569] leading-relaxed max-w-md mx-auto">
            {DEMO_CHAPTERS[0].subtitle}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pointer-events-auto">
            <button
              type="button"
              onClick={onLaunch}
              className="sr-press-btn inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-[#0066FF] hover:bg-[#1A75FF] text-white text-sm font-semibold cursor-pointer shadow-[0_12px_30px_-10px_rgba(0,102,255,0.45)]"
            >
              Try It Now <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const st = scrollTriggerRef.current;
                if (!st) return;
                const y = st.start + (st.end - st.start) * DEMO_CHAPTERS[1].jumpProgress;
                window.scrollTo({ top: y, behavior: 'smooth' });
              }}
              className="sr-press-btn inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-full bg-white hover:bg-[#EFF3F9] border border-[#E2E8F0] text-[#0F172A] text-sm font-medium cursor-pointer shadow-[0_6px_18px_-10px_rgba(15,23,42,0.16)]"
            >
              Scroll to explore <ArrowDown className="w-3.5 h-3.5 text-[#475569]" />
            </button>
          </div>
        </div>
      </div>

      {/* ===================================================================
          CHAPTERS 2, 3, 4: AUTHENTIC TITANIUM iPHONE 16 PRO STAGE
      =================================================================== */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-3 sm:px-6 pt-[64px] pb-4 lg:pt-18 lg:pb-5 pointer-events-none">
        {/* Compact Mobile Chapter Indicator (shown only on <1024px) */}
        <div className="mobile-chapter-bar lg:hidden w-full max-w-[min(100%,320px)] mb-2 px-1 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[#0066FF]">
              {currentChapterMeta.shortLabel}
            </span>
            <p className="text-[clamp(10.5px,3vw,12px)] text-[#0F172A] font-medium truncate min-w-0">
              {chapterTitle.slice(0, typedLen)}
              {isTypingTitle && (
                <span
                  aria-hidden="true"
                  className="sr-typing-caret inline-block w-[1.5px] h-[0.9em] bg-[#0066FF] align-middle ml-0.5 rounded-full"
                />
              )}
              <span className="invisible" aria-hidden="true">
                {chapterTitle.slice(typedLen)}
              </span>
            </p>
          </div>
          <div className="w-10 h-1 rounded-full bg-[#E2E8F0] overflow-hidden shrink-0">
            <div
              ref={topProgressFillRef}
              className="h-full w-full bg-[#0066FF] origin-left"
              style={{ transform: 'scaleX(0.02)' }}
            />
          </div>
        </div>

        {/* Centered Layout (Stable-Sized iPhone on Mobile, iPhone + Context Panel on Desktop) */}
        <div className="w-full max-w-[960px] flex items-center justify-center lg:gap-14">
          {/* -------------------- AUTHENTIC SLIM TITANIUM iPHONE FRAME -------------------- */}
          <div className="phone-stage-wrap sr-iphone-frame shrink-0 pointer-events-auto relative rounded-[44px] lg:rounded-[48px] p-[4.5px] sr-iphone-titanium flex flex-col">
            {/* Physical left side buttons (Action + Volume Up / Down) */}
            <span
              aria-hidden="true"
              className="sr-iphone-btn-left pointer-events-none absolute -left-[2.5px] top-[104px] w-[3px] h-[22px] rounded-l-xs"
            />
            <span
              aria-hidden="true"
              className="sr-iphone-btn-left pointer-events-none absolute -left-[2.5px] top-[146px] w-[3px] h-[44px] rounded-l-xs"
            />
            <span
              aria-hidden="true"
              className="sr-iphone-btn-left pointer-events-none absolute -left-[2.5px] top-[200px] w-[3px] h-[44px] rounded-l-xs"
            />
            {/* Physical right side button (Power / Side) */}
            <span
              aria-hidden="true"
              className="sr-iphone-btn-right pointer-events-none absolute -right-[2.5px] top-[168px] w-[3px] h-[66px] rounded-r-xs"
            />

            {/* Deep Black Glass Bezel */}
            <div className="relative flex-1 min-h-0 rounded-[40px] lg:rounded-[43.5px] bg-[#0B0C0F] p-[6px] flex flex-col">
              {/* Inner Light OLED Screen */}
              <div className="relative flex-1 min-h-0 rounded-[35px] lg:rounded-[38px] bg-[#F7F9FC] overflow-hidden flex flex-col border border-black/10">
                {/* Authentic iOS Status Bar + Dynamic Island */}
                <div className="relative h-9 lg:h-10 px-5 lg:px-6 flex items-center justify-between text-[10.5px] lg:text-[11px] font-semibold text-[#0F172A] shrink-0 bg-white">
                  <span className="tabular-nums tracking-tight">9:41</span>
                  <div
                    aria-hidden="true"
                    className="absolute left-1/2 top-1.5 lg:top-2 -translate-x-1/2 w-[82px] lg:w-[92px] h-[21px] lg:h-[24px] rounded-full bg-black flex items-center justify-end pr-2.5"
                  >
                    <span className="w-[7px] lg:w-[8px] h-[7px] lg:h-[8px] rounded-full bg-[#131826] border border-[#2A3348] flex items-center justify-center">
                      <span className="w-[3px] h-[3px] rounded-full bg-[#2B4E8A]/80" />
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {/* Cellular bars */}
                    <svg viewBox="0 0 18 12" className="w-[14px] lg:w-[15px] h-[9px] lg:h-[10px] fill-[#0F172A]">
                      <rect x="0" y="7.5" width="3" height="4.5" rx="0.8" />
                      <rect x="4.5" y="5" width="3" height="7" rx="0.8" />
                      <rect x="9" y="2.5" width="3" height="9.5" rx="0.8" />
                      <rect x="13.5" y="0" width="3" height="12" rx="0.8" opacity="0.3" />
                    </svg>
                    {/* Wi-Fi */}
                    <svg viewBox="0 0 16 12" className="w-[12px] lg:w-[13px] h-[9px] lg:h-[10px] fill-[#0F172A]">
                      <path d="M8 9.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Zm0-3.2c-1.8 0-3.4.7-4.5 1.8l1.2 1.2a4.8 4.8 0 0 1 6.6 0l1.2-1.2A6.4 6.4 0 0 0 8 6Zm0-3.3C5.3 2.7 2.8 3.8 1 5.6l1.2 1.2a8.2 8.2 0 0 1 11.6 0L15 5.6a9.8 9.8 0 0 0-7-2.9Z" />
                    </svg>
                    {/* iPhone Battery */}
                    <div className="flex items-center">
                      <span className="w-[20px] h-[10px] rounded-[3px] border border-[#0F172A]/45 p-[1.5px] flex items-center">
                        <span className="w-[82%] h-full rounded-[1.5px] bg-[#0F172A]" />
                      </span>
                      <span className="w-[1.5px] h-[4px] rounded-r-full bg-[#0F172A]/45 ml-[1px]" />
                    </div>
                  </div>
                </div>

                {/* SnapRecall Mobile App Header + Scrubbed Search Bar */}
                <div className="relative px-3 pt-1 pb-2 bg-white border-b border-[#E2E8F0] space-y-1.5 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <img src="/favicon.png" alt="" className="w-4 h-4 object-contain" />
                      <span className="font-bold tracking-[-0.03em] text-[13px] lg:text-[15px] leading-none text-[#081736]">
                        Snap<span className="text-[#0066FF]">Recall</span>
                      </span>
                    </div>
                  </div>

                  {/* Scrub-driven Search Input */}
                  <div className="h-8 rounded-full bg-[#F7F9FC] border border-[#E2E8F0] px-2.5 flex items-center gap-1.5 overflow-hidden">
                    <Search className="w-3.5 h-3.5 text-[#0066FF] shrink-0" />
                    <div
                      className="relative flex-1 min-w-0 flex items-center overflow-hidden"
                      style={{
                        WebkitMaskImage: 'linear-gradient(to right, black 90%, transparent 100%)',
                        maskImage: 'linear-gradient(to right, black 90%, transparent 100%)',
                      }}
                    >
                      <span
                        ref={placeholderRef}
                        className="text-[10.5px] text-[#64748B] whitespace-nowrap"
                      >
                        Search screenshots…
                      </span>
                      <span className="absolute inset-y-0 left-0 flex items-center text-[10.5px] text-[#0F172A] font-medium whitespace-nowrap">
                        <span ref={queryTextRef} />
                        <span
                          ref={caretRef}
                          className="sr-typing-caret inline-block w-[1.5px] h-3.5 bg-[#0066FF] ml-0.5 rounded-full"
                          style={{ visibility: 'hidden', opacity: 0 }}
                        />
                      </span>
                    </div>
                    <span
                      ref={modePillRef}
                      className="shrink-0 min-w-[44px] text-center text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-[#0066FF]/10 text-[#0066FF]"
                    >
                      Hybrid
                    </span>
                  </div>

                  {/* Bottom scrubbed progress hairline */}
                  <div className="absolute inset-x-0 bottom-0 h-[2px] bg-[#E2E8F0]">
                    <div
                      ref={progressFillRef}
                      className="h-full w-full bg-[#0066FF] origin-left"
                      style={{ transform: 'scaleX(0.02)' }}
                    />
                  </div>
                </div>

                {/* Dynamic Screen Viewport */}
                <div className="relative flex-1 min-h-0 overflow-hidden bg-[#F7F9FC]">
                  {/* LAYER 1: Mixed 2x3 Phone Gallery Grid */}
                  <div className="layer-phone-grid absolute inset-0 p-2 lg:p-3 flex flex-col gap-1.5 lg:gap-2">
                    <div className="flex items-center justify-between text-[9px] lg:text-[10px] text-[#64748B] px-0.5 shrink-0">
                      <span className="font-semibold text-[#0F172A]">Recent Captures</span>
                      <span>6 sample items</span>
                    </div>
                    <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-3 gap-1.5 lg:gap-2">
                      {PHONE_MIXED_GALLERY.map((card) => (
                        <div
                          key={card.id}
                          className="rounded-lg lg:rounded-xl bg-white border border-[#E2E8F0] p-1 flex flex-col min-h-0 overflow-hidden"
                        >
                          <div className="flex-1 min-h-0 w-full overflow-hidden rounded-md lg:rounded-lg">
                            <DemoScreenshotArtwork variant={card.id} />
                          </div>
                          <p className="text-[7px] lg:text-[8.5px] text-[#475569] truncate px-0.5 pt-0.5 shrink-0">
                            {card.filename}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* LAYER 2: Visual Search — 3 Dark Dashboards */}
                  <div className="layer-visual absolute inset-0 p-2 lg:p-3 flex flex-col gap-1.5 lg:gap-2">
                    <div className="flex items-center justify-between text-[9px] lg:text-[10px] px-0.5 shrink-0">
                      <span className="font-semibold text-[#0F172A] inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#0066FF]" /> Visual Matches (3)
                      </span>
                      <span className="text-[#059669] font-medium">Color &amp; Layout</span>
                    </div>
                    <div className="flex-1 min-h-0 flex flex-col justify-center gap-1.5 lg:gap-2.5">
                      {VISUAL_MATCH_ITEMS.map((item) => (
                        <div
                          key={item.id}
                          className="visual-result-card flex-1 min-h-0 rounded-xl bg-white border border-[#059669]/30 p-1.5 lg:p-2 flex flex-col gap-1 shadow-[0_6px_16px_-10px_rgba(15,23,42,0.12)]"
                        >
                          <div className="flex-1 min-h-0 w-full overflow-hidden rounded-lg">
                            <DemoScreenshotArtwork variant={item.id} />
                          </div>
                          <div className="flex items-center justify-between gap-1.5 px-0.5 shrink-0">
                            <span className="text-[8.5px] lg:text-[10px] font-medium text-[#0F172A] truncate">
                              {item.filename}
                            </span>
                            <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#059669]/12 border border-[#059669]/30 text-[8.5px] lg:text-[9px] font-semibold text-[#059669] tabular-nums">
                              {item.visualScore}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* LAYER 3: OCR Search — JazzCash Receipt + Pixel-Locked SVG Highlights */}
                  <div className="layer-ocr absolute inset-0 p-2 lg:p-3 flex flex-col items-center justify-center gap-1.5 lg:gap-2">
                    <div className="ocr-receipt-frame flex-1 min-h-0 w-full flex items-center justify-center will-change-transform">
                      <div className="h-full max-h-[285px] lg:max-h-[385px] aspect-[325/717] rounded-[16px] lg:rounded-[18px] bg-white border border-[#E2E8F0] p-1 lg:p-1.5 flex items-center justify-center shadow-[0_8px_20px_-10px_rgba(15,23,42,0.14)]">
                        <JazzCashReceiptSvg
                          withOcrOverlays
                          className="h-full w-auto max-w-full"
                        />
                      </div>
                    </div>
                    <div className="ocr-bottom-chip w-full rounded-xl bg-white border border-[#E2E8F0] px-2.5 py-1.5 lg:px-3 lg:py-2 flex items-center justify-between gap-2 shrink-0">
                      <div>
                        <p className="text-[8px] text-[#64748B]">Amount</p>
                        <p className="text-[11px] font-bold text-[#0066FF] tabular-nums">
                          Rs. 2,500
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[8px] text-[#64748B]">Transaction ID</p>
                        <p className="text-[10px] font-mono font-semibold text-[#059669]">
                          094827165432
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* LAYER 4: Hybrid Search + Privacy + Try It Now */}
                  <div className="layer-hybrid absolute inset-0 p-2 pb-2.5 lg:p-3 lg:pb-3.5 flex flex-col justify-between gap-1.5 lg:gap-2.5">
                    <div className="space-y-1 shrink-0">
                      <div className="flex items-center justify-between text-[9px] lg:text-[10px] px-0.5">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                          <Terminal className="w-3 h-3 text-[#DC2626]" /> Top Match
                        </span>
                        <span className="text-[#0066FF] font-medium truncate">
                          &ldquo;{JS_ERROR_SAMPLE.cleanedQuery}&rdquo;
                        </span>
                      </div>
                      <JsErrorArtwork compact />
                    </div>

                    <div className="space-y-1 shrink-0">
                      {PRIVACY_PILLARS.slice(0, 2).map((pillar, i) => {
                        const Icon = PRIVACY_ICONS[i];
                        return (
                          <div
                            key={pillar.title}
                            className="hybrid-item flex items-center gap-1.5 lg:gap-2 rounded-lg lg:rounded-xl bg-white border border-[#E2E8F0] px-2 lg:px-2.5 py-1 lg:py-1.5"
                          >
                            <Icon className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-[#059669] shrink-0" />
                            <span className="text-[9px] lg:text-[11px] font-medium text-[#0F172A] truncate">
                              {pillar.title}
                            </span>
                          </div>
                        );
                      })}
                      <div className="hybrid-item hidden lg:flex items-center gap-2 rounded-xl bg-[#0066FF]/10 border border-[#0066FF]/25 px-2.5 py-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#0066FF] shrink-0" />
                        <span className="text-[10px] text-[#0F172A] truncate">
                          Dark-mode OCR + Roman Urdu
                        </span>
                      </div>
                    </div>

                    <div className="hybrid-cta shrink-0">
                      <button
                        type="button"
                        onClick={onLaunch}
                        className="sr-press-btn w-full inline-flex items-center justify-center gap-1.5 py-2 lg:py-3 px-4 rounded-full bg-[#0066FF] hover:bg-[#1A75FF] text-white text-[11px] lg:text-xs font-bold cursor-pointer shadow-[0_10px_24px_-8px_rgba(0,102,255,0.45)]"
                      >
                        Try It Now <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bottom SnapRecall Mobile Navigation Bar + iOS Home Indicator */}
                <div className="bg-[#F7F9FC] px-1.5 lg:px-2 pt-2 pb-1.5 shrink-0 flex flex-col gap-1.5 relative z-10">
                  <div className="rounded-full bg-white border border-[#E2E8F0] px-1 py-0.5 lg:py-1 grid grid-cols-5 items-center shadow-[0_8px_20px_-10px_rgba(15,23,42,0.16)]">
                    {[
                      { label: 'Timeline', icon: Clock, active: true },
                      { label: 'Favorites', icon: Heart, active: false },
                    ].map((nav) => {
                      const Icon = nav.icon;
                      return (
                        <div
                          key={nav.label}
                          className={`flex flex-col items-center justify-center gap-0.5 py-0.5 rounded-full text-[7.5px] lg:text-[8.5px] font-medium ${
                            nav.active ? 'text-[#0066FF] bg-[#0066FF]/10' : 'text-[#64748B]'
                          }`}
                        >
                          <Icon className="w-3 h-3 lg:w-3.5 lg:h-3.5" />
                          <span>{nav.label}</span>
                        </div>
                      );
                    })}

                    {/* Raised Center Voice Search Mic Button */}
                    <div
                      aria-hidden="true"
                      className="-mt-4 lg:-mt-5 w-8 h-8 lg:w-10 lg:h-10 rounded-full mx-auto flex items-center justify-center bg-[#0066FF] text-white border-[2.5px] lg:border-[3px] border-[#F7F9FC] shadow-[0_8px_18px_-4px_rgba(0,102,255,0.55)]"
                    >
                      <Mic className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                    </div>

                    {[
                      { label: 'Albums', icon: Layers, active: false },
                      { label: 'Dupes', icon: CopyCheck, active: false },
                    ].map((nav) => {
                      const Icon = nav.icon;
                      return (
                        <div
                          key={nav.label}
                          className={`flex flex-col items-center justify-center gap-0.5 py-0.5 rounded-full text-[7.5px] lg:text-[8.5px] font-medium ${
                            nav.active ? 'text-[#0066FF] bg-[#0066FF]/10' : 'text-[#64748B]'
                          }`}
                        >
                          <Icon className="w-3 h-3 lg:w-3.5 lg:h-3.5" />
                          <span>{nav.label}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-center pt-0.5" aria-hidden="true">
                    <span className="w-[96px] lg:w-[108px] h-[4px] rounded-full bg-[#0F172A]/20" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* -------------------- DESKTOP EDITORIAL CONTEXT PANEL -------------------- */}
          <aside className="desktop-context-panel hidden lg:flex shrink-0 pointer-events-auto flex-col justify-center w-[420px] xl:w-[460px] space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-wide text-[#0066FF]">
                {currentChapterMeta.shortLabel}
              </p>
              <h2 className="font-serif-editorial text-5xl leading-[1.02] tracking-[-0.02em] text-[#0F172A]">
                {chapterTitle.slice(0, typedLen)}
                {isTypingTitle && (
                  <span
                    aria-hidden="true"
                    className="sr-typing-caret inline-block w-[2px] h-[0.78em] bg-[#0066FF] align-middle ml-0.5 rounded-full"
                  />
                )}
                <span className="invisible" aria-hidden="true">
                  {chapterTitle.slice(typedLen)}
                </span>
              </h2>
              <p className="text-[15px] text-[#475569] leading-relaxed">
                {currentChapterMeta.subtitle}
              </p>
            </div>

            {activeChapter === 2 ? (
              <div className="rounded-2xl bg-white/95 border border-[#E2E8F0] divide-y divide-[#E2E8F0] overflow-hidden shadow-[0_12px_32px_-20px_rgba(15,23,42,0.12)]">
                {JAZZCASH_RECEIPT_META.map((row) => (
                  <div key={row.label} className="px-4 py-3 flex items-center justify-between gap-4">
                    <span className="text-xs text-[#475569]">{row.label}</span>
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        row.highlighted === 'amount'
                          ? 'text-[#0066FF]'
                          : row.highlighted === 'tid'
                            ? 'text-[#059669] font-mono'
                            : 'text-[#0F172A]'
                      }`}
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            ) : activeChapter === 3 ? (
              <div className="rounded-2xl bg-white/95 border border-[#E2E8F0] p-4 space-y-3 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.12)]">
                {JS_ERROR_SAMPLE.signals.map((sig) => (
                  <div key={sig.label} className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#0F172A]">{sig.label}</p>
                    <p className="text-xs text-[#475569] leading-snug">{sig.detail}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-white/95 border border-[#E2E8F0] p-4 space-y-3 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.12)]">
                {PRIVACY_PILLARS.map((pillar, i) => {
                  const Icon = PRIVACY_ICONS[i];
                  return (
                    <div key={pillar.title} className="flex items-start gap-3">
                      <Icon className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">{pillar.title}</p>
                        <p className="text-xs text-[#475569]">{pillar.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              {DEMO_CHAPTERS.map((ch) => {
                const active = activeChapter === ch.index;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      const st = scrollTriggerRef.current;
                      if (!st) return;
                      const targetY = st.start + (st.end - st.start) * ch.jumpProgress;
                      window.scrollTo({ top: targetY, behavior: 'smooth' });
                    }}
                    className={`sr-press-btn h-1.5 rounded-full transition-all cursor-pointer ${
                      active ? 'w-9 bg-[#0066FF]' : 'w-4 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                    }`}
                    aria-label={`Jump to ${ch.shortLabel} chapter`}
                  />
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

export function ScrollProductDemo(props: ScrollProductDemoProps) {
  const reducedMotion = usePrefersReducedMotion();
  return reducedMotion ? (
    <ReducedMotionDemoFlow {...props} />
  ) : (
    <InteractivePhoneScrollDemo {...props} />
  );
}
