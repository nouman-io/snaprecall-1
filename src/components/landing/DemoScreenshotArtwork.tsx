import { Check, Terminal } from 'lucide-react';
import { useId } from 'react';
import {
  type DemoArtworkVariant,
  JAZZCASH_CARD_BOUNDS,
  JAZZCASH_IMAGE_PATH,
  JAZZCASH_IMAGE_SIZE,
  JAZZCASH_OCR_HIGHLIGHTS,
  JAZZCASH_SVG_VIEWBOX,
  JS_ERROR_SAMPLE,
} from './demoData';

interface JazzCashReceiptSvgProps {
  withOcrOverlays?: boolean;
  alwaysShowHighlights?: boolean;
  className?: string;
  onImageLoad?: () => void;
}

/**
 * Pixel-locked SVG renderer for /cards/jazzcash.jpg.
 * Uses per-instance useId() so hidden 3D cloud copies never collide with visible clipPaths.
 */
export function JazzCashReceiptSvg({
  withOcrOverlays = false,
  alwaysShowHighlights = false,
  className = '',
  onImageLoad,
}: JazzCashReceiptSvgProps) {
  const rawId = useId().replace(/:/g, '');
  const clipId = `jc-clip-${rawId}`;
  const beamGradId = `jc-beam-${rawId}`;

  return (
    <svg
      viewBox={JAZZCASH_SVG_VIEWBOX}
      preserveAspectRatio="xMidYMid meet"
      className={`block select-none ${className}`}
      role="img"
      aria-label="Sample JazzCash payment receipt showing Rs. 2,500 and Transaction ID 094827165432"
    >
      <defs>
        <clipPath id={clipId}>
          <rect
            x={JAZZCASH_CARD_BOUNDS.x}
            y={JAZZCASH_CARD_BOUNDS.y}
            width={JAZZCASH_CARD_BOUNDS.width}
            height={JAZZCASH_CARD_BOUNDS.height}
            rx="22"
          />
        </clipPath>
        {withOcrOverlays && (
          <linearGradient id={beamGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(0, 102, 255, 0)" />
            <stop offset="80%" stopColor="rgba(0, 102, 255, 0.22)" />
            <stop offset="100%" stopColor="rgba(0, 102, 255, 0.65)" />
          </linearGradient>
        )}
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <image
          href={JAZZCASH_IMAGE_PATH}
          x="0"
          y="0"
          width={JAZZCASH_IMAGE_SIZE.width}
          height={JAZZCASH_IMAGE_SIZE.height}
          onLoad={onImageLoad}
        />

        {withOcrOverlays && (
          <>
            {!alwaysShowHighlights && (
              <g className="ocr-scan-beam opacity-0 pointer-events-none">
                <rect
                  x={JAZZCASH_CARD_BOUNDS.x}
                  y={JAZZCASH_CARD_BOUNDS.y}
                  width={JAZZCASH_CARD_BOUNDS.width}
                  height="96"
                  fill={`url(#${beamGradId})`}
                />
                <line
                  x1={JAZZCASH_CARD_BOUNDS.x}
                  y1={JAZZCASH_CARD_BOUNDS.y + 96}
                  x2={JAZZCASH_CARD_BOUNDS.x + JAZZCASH_CARD_BOUNDS.width}
                  y2={JAZZCASH_CARD_BOUNDS.y + 96}
                  stroke="#0066FF"
                  strokeWidth="2.5"
                />
              </g>
            )}

            {JAZZCASH_OCR_HIGHLIGHTS.map((hl) => (
              <g
                key={hl.id}
                className={`ocr-highlight-${hl.id} pointer-events-none ${
                  alwaysShowHighlights ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <rect
                  x={hl.x}
                  y={hl.y}
                  width={hl.width}
                  height={hl.height}
                  rx="7"
                  fill={hl.fill}
                  stroke={hl.stroke}
                  strokeWidth="2.5"
                />
                <rect
                  x={hl.tagX}
                  y={hl.tagY}
                  width={hl.tagWidth}
                  height="18"
                  rx="9"
                  fill={hl.tagBg}
                />
                <text
                  x={hl.tagX + hl.tagWidth / 2}
                  y={hl.tagY + 12.2}
                  textAnchor="middle"
                  fill={hl.tagText}
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="'DM Sans', sans-serif"
                  letterSpacing="0.02em"
                >
                  {hl.label.toUpperCase()}
                </text>
              </g>
            ))}
          </>
        )}
      </g>

      <rect
        x={JAZZCASH_CARD_BOUNDS.x + 1}
        y={JAZZCASH_CARD_BOUNDS.y + 1}
        width={JAZZCASH_CARD_BOUNDS.width - 2}
        height={JAZZCASH_CARD_BOUNDS.height - 2}
        rx="22"
        fill="none"
        stroke="rgba(241, 243, 245, 0.14)"
        strokeWidth="2"
      />
    </svg>
  );
}

interface JsErrorArtworkProps {
  expanded?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Realistic dark-mode VS Code window showing a JavaScript TypeError.
 */
export function JsErrorArtwork({
  expanded = false,
  compact = false,
  className = '',
}: JsErrorArtworkProps) {
  return (
    <div
      className={`flex flex-col bg-[#13141A] border border-[#25262E] overflow-hidden select-none ${
        expanded ? 'rounded-2xl' : 'rounded-xl h-full w-full'
      } ${className}`}
    >
      {/* Window chrome */}
      <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#1A1B23] border-b border-[#25262E]">
        <div className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F87171]/80" />
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400/80" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]/80" />
        </div>
        <span
          className={`font-mono text-[#9BA1A6] truncate ${
            expanded && !compact ? 'text-[11px]' : compact ? 'text-[9.5px]' : 'text-[8px]'
          }`}
        >
          {JS_ERROR_SAMPLE.editorFile}
        </span>
        <span className="w-4" />
      </div>

      {/* Code pane */}
      <div
        className={`font-mono leading-relaxed text-[#F1F3F5]/90 ${
          compact
            ? 'px-2.5 py-2 text-[9px] space-y-0.5'
            : expanded
              ? 'px-4 py-3.5 text-[11.5px] sm:text-[12.5px] space-y-1'
              : 'px-2 py-1.5 text-[7px] space-y-0.5 flex-1'
        }`}
      >
        <p className="truncate">
          <span className="text-[#6B7280] mr-1.5">39</span>
          <span className="text-[#60A5FA]">const</span> tokens = query.toLowerCase().split(
          <span className="text-[#34D399]">' '</span>);
        </p>
        <p className="truncate">
          <span className="text-[#6B7280] mr-1.5">40</span>
          <span className="text-[#38BDF8]">return</span> items.map((item) =&gt; {'{'}
        </p>
        {!compact && (
          <p className="truncate">
            <span className="text-[#6B7280] mr-1.5">41</span>
            {'  '}
            <span className="text-[#60A5FA]">const</span> score = item.embedding?.length ?{' '}
            <span className="text-amber-300">1</span> : <span className="text-amber-300">0</span>;
          </p>
        )}
        <p className="truncate rounded bg-[#F87171]/15 text-[#FECACA] px-1 -mx-1 border border-[#F87171]/35">
          <span className="text-[#F87171]/80 mr-1.5">42</span>
          {'  '}
          <span className="text-[#38BDF8]">return</span> score *{' '}
          <span className="underline decoration-[#F87171] decoration-wavy">item.meta.weight</span>;
        </p>
        <p className="truncate">
          <span className="text-[#6B7280] mr-1.5">43</span>
          {'}'});
        </p>
      </div>

      {/* Bottom terminal error panel */}
      <div
        className={`bg-[#0B0C0F] border-t border-[#25262E] ${
          compact ? 'px-2.5 py-2 space-y-1.5' : expanded ? 'px-4 py-3.5 space-y-2' : 'px-2 py-1.5 space-y-1'
        }`}
      >
        <div className="flex items-center gap-1.5 text-[#9BA1A6]">
          <Terminal
            className={
              compact
                ? 'w-3 h-3 text-[#F87171]'
                : expanded
                  ? 'w-3.5 h-3.5 text-[#F87171]'
                  : 'w-2.5 h-2.5 text-[#F87171]'
            }
          />
          <span
            className={`font-semibold uppercase tracking-wider text-[#6B7280] ${
              compact ? 'text-[8.5px]' : expanded ? 'text-[10px]' : 'text-[6.5px]'
            }`}
          >
            Terminal • Error
          </span>
        </div>

        <div
          className={`rounded-lg bg-[#F87171]/12 border border-[#F87171]/35 font-mono ${
            compact ? 'p-2 space-y-1' : expanded ? 'p-3 space-y-1.5' : 'p-1.5 space-y-0.5'
          }`}
        >
          <p
            className={`font-semibold text-[#FECACA] leading-snug ${
              compact
                ? 'text-[9.5px]'
                : expanded
                  ? 'text-[11.5px] sm:text-[12.5px]'
                  : 'text-[7px] line-clamp-2'
            }`}
          >
            {JS_ERROR_SAMPLE.errorTitle}
          </p>
          {(expanded || compact) && (
            <div
              className={`space-y-0.5 text-[#F87171]/90 pt-0.5 ${
                compact ? 'text-[7.5px]' : 'text-[10.5px]'
              }`}
            >
              {(compact ? JS_ERROR_SAMPLE.stackLines.slice(0, 1) : JS_ERROR_SAMPLE.stackLines).map(
                (line) => (
                  <p key={line} className="truncate">
                    {line}
                  </p>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DashboardArtwork({ variant }: { variant: 'dash-pulse' | 'dash-revenue' | 'dash-ops' }) {
  const revGradId = `rev-grad-${useId().replace(/:/g, '')}`;

  if (variant === 'dash-pulse') {
    const bars = [38, 62, 48, 78, 66, 92, 81, 98];
    return (
      <div className="h-full w-full bg-[#090C10] text-[#F1F3F5] rounded-xl border border-[#25262E] p-2 flex flex-col gap-1.5 overflow-hidden select-none">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 min-w-0">
            <span className="w-1.5 h-1.5 rounded-xs bg-[#34D399] shrink-0" />
            <span className="text-[8.5px] font-semibold tracking-tight text-white whitespace-nowrap">
              PulseMetrics
            </span>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-[#052e16] text-[6.5px] font-bold shrink-0">
            + New
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {[
            { k: 'MRR', v: '$84k', d: '+18%' },
            { k: 'Users', v: '24k', d: '+12%' },
            { k: 'Conv', v: '6.4%', d: '+4%' },
          ].map((m) => (
            <div key={m.k} className="rounded bg-[#11151E] border border-[#25262E] p-1">
              <p className="text-[5.5px] text-[#9BA1A6] leading-none">{m.k}</p>
              <p className="text-[8px] font-bold text-white leading-tight mt-0.5 tabular-nums">
                {m.v}
              </p>
              <span className="text-[5.5px] font-semibold text-[#34D399] tabular-nums">{m.d}</span>
            </div>
          ))}
        </div>

        <div className="flex-1 min-h-[26px] rounded bg-[#10141C] border border-[#25262E] px-1.5 pb-1 pt-1.5 flex items-end gap-1">
          {bars.map((h, i) => (
            <span
              key={i}
              className={`flex-1 rounded-t-[2px] ${i % 2 === 0 ? 'bg-emerald-500' : 'bg-[#34D399]/85'}`}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'dash-revenue') {
    return (
      <div className="h-full w-full bg-[#090C10] text-[#F1F3F5] rounded-xl border border-[#25262E] p-2 flex gap-1.5 overflow-hidden select-none">
        <div className="w-[22%] rounded bg-[#10141C] border border-[#25262E] p-1 flex flex-col gap-1 shrink-0">
          <span className="h-1 w-full rounded-full bg-[#34D399]" />
          <span className="h-2 w-full rounded bg-[#34D399]/20 border border-[#34D399]/35" />
          <span className="h-1 w-4/5 rounded-full bg-zinc-700" />
          <span className="h-1 w-3/5 rounded-full bg-zinc-700" />
          <span className="mt-auto h-2.5 w-full rounded bg-emerald-500" />
        </div>

        <div className="flex-1 flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[8.5px] font-semibold text-white whitespace-nowrap">Revenue</span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-[#052e16] text-[6px] font-bold shrink-0">
              Live
            </span>
          </div>

          <div className="flex-1 rounded bg-[#11151E] border border-[#25262E] p-1.5 flex flex-col justify-between min-h-0">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-[9.5px] font-bold text-white tabular-nums">$128k</span>
              <span className="text-[6px] font-semibold text-[#34D399] tabular-nums">+22%</span>
            </div>
            <svg viewBox="0 0 180 52" className="w-full h-8 overflow-visible">
              <defs>
                <linearGradient id={revGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(52,211,153,0.45)" />
                  <stop offset="100%" stopColor="rgba(52,211,153,0)" />
                </linearGradient>
              </defs>
              <path
                d="M0 40 L24 34 L48 38 L74 26 L98 28 L124 16 L152 19 L180 7 L180 52 L0 52 Z"
                fill={`url(#${revGradId})`}
              />
              <path
                d="M0 40 L24 34 L48 38 L74 26 L98 28 L124 16 L152 19 L180 7"
                fill="none"
                stroke="#34D399"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-[#090C10] text-[#F1F3F5] rounded-xl border border-[#25262E] p-2 flex flex-col gap-1.5 overflow-hidden select-none">
      <div className="flex items-center justify-between gap-1 shrink-0">
        <span className="text-[8.5px] font-semibold text-white whitespace-nowrap">Ops UI</span>
        <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-[#052e16] text-[6px] font-bold shrink-0">
          Deploy
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 flex-1 min-h-0">
        <div className="rounded bg-[#11151E] border border-[#25262E] p-1.5 flex flex-col justify-between overflow-hidden">
          <span className="text-[6px] text-[#9BA1A6] leading-none">Uptime</span>
          <span className="text-[9.5px] font-bold text-[#34D399] leading-none tabular-nums">
            99.9%
          </span>
          <div className="h-1 rounded-full bg-zinc-800 overflow-hidden shrink-0">
            <div className="h-full w-[94%] rounded-full bg-[#34D399]" />
          </div>
        </div>
        <div className="rounded bg-[#11151E] border border-[#25262E] p-1.5 flex flex-col justify-between overflow-hidden">
          <span className="text-[6px] text-[#9BA1A6] leading-none">Speed</span>
          <span className="text-[9px] font-bold text-white leading-none tabular-nums">1.4k/s</span>
          <div className="h-1 rounded-full bg-zinc-800 overflow-hidden shrink-0">
            <div className="h-full w-[76%] rounded-full bg-emerald-500" />
          </div>
        </div>
      </div>
    </div>
  );
}

const HERO_CARD_IMAGES: Partial<
  Record<DemoArtworkVariant, { src: string; alt: string; fit?: 'contain' | 'cover' }>
> = {
  'dash-pulse': {
    src: '/demo/demo-dashboard.jpg',
    alt: 'PulseMetrics Executive Overview Dashboard',
    fit: 'cover',
  },
  'error-js': {
    src: '/demo/demo-code-error.jpg',
    alt: 'Uncaught TypeError in searchEngine.js',
    fit: 'cover',
  },
  'dash-revenue': {
    src: '/demo/demo-code-error.jpg',
    alt: 'Uncaught TypeError in searchEngine.js',
    fit: 'cover',
  },
  'poster-hackathon': {
    src: '/demo/demo-hackathon.jpg',
    alt: 'Hackathon Winter 2026 Registration Deadline',
    fit: 'cover',
  },
  'receipt-easypaisa': {
    src: '/demo/demo-easypaisa.jpg',
    alt: 'EasyPaisa Money Transfer Receipt Rs. 1,200',
    fit: 'cover',
  },
  'receipt-jazzcash': {
    src: '/demo/demo-jazzcash.jpg',
    alt: 'JazzCash Payment Successful Rs. 2,500',
    fit: 'cover',
  },
  'notes-rrf': {
    src: '/demo/demo-lecture.jpg',
    alt: 'Lecture 07 - Vector Search and Reciprocal Rank Fusion',
    fit: 'cover',
  },
  'poster-pass': {
    src: '/demo/demo-hackathon.jpg',
    alt: 'Hackathon Winter 2026 Registration Deadline',
    fit: 'cover',
  },
};

export function DemoScreenshotArtwork({ variant }: { variant: DemoArtworkVariant }) {
  const img = HERO_CARD_IMAGES[variant];
  if (img) {
    return (
      <img
        src={img.src}
        alt={img.alt}
        loading="eager"
        decoding="async"
        className={`h-full w-full rounded-xl bg-white border border-black/10 select-none ${
          img.fit === 'contain' ? 'object-contain p-1' : 'object-cover object-top'
        }`}
      />
    );
  }

  switch (variant) {
    case 'dash-pulse':
    case 'dash-ops':
      return <DashboardArtwork variant={variant} />;

    case 'dash-revenue':
      return <JsErrorArtwork />;

    case 'receipt-jazzcash':
      return (
        <div className="h-full w-full bg-[#13141A] rounded-xl border border-[#25262E] p-1 flex items-center justify-center overflow-hidden">
          <JazzCashReceiptSvg className="h-full w-auto max-w-full" />
        </div>
      );

    case 'error-js':
      return <JsErrorArtwork />;

    case 'poster-hackathon':
      return (
        <div className="h-full w-full rounded-xl border border-[#25262E] bg-[#141628] p-2 flex flex-col justify-between overflow-hidden select-none text-white">
          <div className="flex items-center justify-between">
            <span className="px-1.5 py-0.5 rounded-full bg-[#0066FF]/20 border border-[#0066FF]/40 text-[5.5px] font-semibold uppercase tracking-wide text-[#93B6F9]">
              Buildathon
            </span>
            <span className="text-[6px] text-[#34D399] font-semibold">2026</span>
          </div>
          <div className="space-y-0.5">
            <p className="text-[10.5px] font-bold leading-none tracking-tight">HACKATHON</p>
            <p className="text-[8.5px] font-semibold text-[#34D399] leading-tight">WINTER 2026</p>
          </div>
          <div className="rounded-md bg-white text-[#0B0C0F] p-1.5 space-y-0.5">
            <p className="text-[5px] font-bold uppercase tracking-wide text-rose-600">Deadline</p>
            <p className="text-[8.5px] font-bold leading-tight">20 Dec 2026</p>
          </div>
        </div>
      );

    case 'receipt-easypaisa':
      return (
        <div className="h-full w-full rounded-xl border border-[#25262E] bg-white text-zinc-900 overflow-hidden flex flex-col select-none">
          <div className="bg-emerald-600 text-white px-2.5 py-2 text-center">
            <p className="text-[9.5px] font-bold tracking-tight">easypaisa</p>
            <p className="text-[6px] text-emerald-100">Transfer Successful</p>
          </div>
          <div className="flex-1 p-2.5 flex flex-col justify-between">
            <div className="text-center">
              <span className="inline-flex w-4 h-4 rounded-full bg-emerald-100 text-emerald-600 items-center justify-center mb-1">
                <Check className="w-2.5 h-2.5" />
              </span>
              <p className="text-[12px] font-bold leading-tight tabular-nums">Rs. 1,200</p>
            </div>
            <div className="space-y-1 text-[6px] border-t border-zinc-200 pt-1.5">
              <div className="flex justify-between gap-1">
                <span className="text-zinc-500">To</span>
                <span className="font-semibold">Bilal Ahmed</span>
              </div>
              <div className="flex justify-between gap-1">
                <span className="text-zinc-500">Ref</span>
                <span className="font-mono font-semibold">EP-773190</span>
              </div>
            </div>
          </div>
        </div>
      );

    case 'chat-squad':
      return (
        <div className="h-full w-full rounded-xl border border-[#25262E] bg-[#0b141a] overflow-hidden flex flex-col select-none">
          <div className="px-2.5 py-1.5 bg-[#1f2c34] border-b border-white/[0.06]">
            <p className="text-[8px] font-semibold text-zinc-100 truncate">Hackathon Squad</p>
            <p className="text-[5.5px] text-zinc-400">3 members</p>
          </div>
          <div className="flex-1 p-2 space-y-1.5 flex flex-col justify-center">
            <div className="max-w-[85%] rounded-lg bg-[#202c33] px-2 py-1">
              <p className="text-[6.5px] text-zinc-100 leading-snug">Search works offline now!</p>
            </div>
            <div className="max-w-[85%] self-end rounded-lg bg-[#005c4b] px-2 py-1">
              <p className="text-[6.5px] text-emerald-50 leading-snug">Pitch slides ready hain.</p>
            </div>
          </div>
        </div>
      );

    case 'notes-rrf':
      return (
        <div className="h-full w-full rounded-xl border border-[#25262E] bg-[#F1F3F5] text-zinc-900 overflow-hidden flex flex-col select-none">
          <div className="bg-[#13141A] text-white px-2.5 py-2">
            <p className="text-[8px] font-semibold truncate">Lecture 07 — Hybrid Ranking</p>
          </div>
          <div className="p-2.5 space-y-1.5 text-[6.5px] text-zinc-700 leading-snug">
            <p>1. Cosine similarity on visual vectors.</p>
            <p>2. Fuzzy BM25 over extracted OCR text.</p>
            <p className="font-semibold text-zinc-900">
              3. RRF merges both ranked lists locally.
            </p>
          </div>
        </div>
      );

    case 'poster-pass':
      return (
        <div className="h-full w-full rounded-xl border border-[#25262E] bg-[#13141A] text-white p-2.5 flex flex-col justify-between overflow-hidden select-none">
          <span className="text-[6px] font-semibold uppercase tracking-wider text-[#0066FF]">
            Demo Day Pass
          </span>
          <div>
            <p className="text-[11px] font-bold leading-tight">Hall B</p>
            <p className="text-[6.5px] text-[#9BA1A6]">Table #14 • 2:00 PM</p>
          </div>
          <div className="grid grid-cols-5 gap-0.5 p-1 rounded bg-white">
            {[1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1].map((cell, i) => (
              <span
                key={i}
                className={`aspect-square rounded-[1px] ${cell ? 'bg-zinc-900' : 'bg-white'}`}
              />
            ))}
          </div>
        </div>
      );
  }
}
