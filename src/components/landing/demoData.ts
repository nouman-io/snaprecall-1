import type { SearchMode } from '../../types/screenshot';

type ChapterId = 'chaos' | 'visual' | 'ocr' | 'hybrid';

interface DemoChapter {
  index: 0 | 1 | 2 | 3;
  id: ChapterId;
  shortLabel: string;
  title: string;
  subtitle: string;
  range: [number, number];
  jumpProgress: number;
  mode: SearchMode;
  modeLabel: string;
  query: string;
}

export const DEMO_CHAPTERS: readonly DemoChapter[] = [
  {
    index: 0,
    id: 'chaos',
    shortLabel: 'Chaos',
    title: 'Every screenshot, scattered.',
    subtitle: 'Receipts, dark UI ideas, terminal errors, and posters buried under generic filenames.',
    range: [0, 0.25],
    jumpProgress: 0.02,
    mode: 'hybrid',
    modeLabel: 'Hybrid',
    query: '',
  },
  {
    index: 1,
    id: 'visual',
    shortLabel: 'Visual',
    title: 'Search by look, layout, or color.',
    subtitle: 'Match dark dashboards with green buttons even when none of those words appear inside the image.',
    range: [0.25, 0.5],
    jumpProgress: 0.44,
    mode: 'visual',
    modeLabel: 'Visual',
    query: 'Wo black dashboard design with green buttons',
  },
  {
    index: 2,
    id: 'ocr',
    shortLabel: 'OCR',
    title: 'Pinpoint receipts and numbers inside images.',
    subtitle: 'Extract amounts and transaction IDs locally, ready to copy without opening every slip.',
    range: [0.5, 0.75],
    jumpProgress: 0.69,
    mode: 'text',
    modeLabel: 'OCR',
    query: 'JazzCash payment 2500',
  },
  {
    index: 3,
    id: 'hybrid',
    shortLabel: 'Hybrid',
    title: 'Understand dark-mode code errors on your device.',
    subtitle: 'Combine Roman Urdu cleanup, visual context, and dark-mode OCR preprocessing — stored locally.',
    range: [0.75, 1],
    jumpProgress: 0.94,
    mode: 'hybrid',
    modeLabel: 'Hybrid',
    query: 'JavaScript wala error',
  },
] as const;

export type DemoArtworkVariant =
  | 'dash-pulse'
  | 'dash-revenue'
  | 'dash-ops'
  | 'receipt-jazzcash'
  | 'error-js'
  | 'poster-hackathon'
  | 'receipt-easypaisa'
  | 'chat-squad'
  | 'notes-rrf'
  | 'poster-pass';

interface CloudPlacement {
  xVw: number;
  yVh: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  opacity: number;
}

interface MobileCloudPlacement {
  xVw: number;
  yVh: number;
  z: number;
  rotZ: number;
  scale: number;
  opacity: number;
}

interface DemoScreenshotItem {
  id: DemoArtworkVariant;
  filename: string;
  collectionLabel: string;
  dateLabel: string;
  aspect: 'landscape' | 'portrait';
  matchesVisualSearch?: boolean;
  visualScore?: number;
  cloud: CloudPlacement;
  mobileCloud?: MobileCloudPlacement;
}

/**
 * Deterministic sample screenshots for the landing-page demonstration only.
 * Never persisted to IndexedDB and never processed by the real AI worker.
 */
export const DEMO_SCREENSHOTS: readonly DemoScreenshotItem[] = [
  {
    id: 'dash-pulse',
    filename: 'PulseMetrics_Dark_UI.png',
    collectionLabel: 'UI & Design',
    dateLabel: 'Today',
    aspect: 'landscape',
    matchesVisualSearch: true,
    visualScore: 94,
    cloud: { xVw: -31, yVh: -24, z: 0, rotX: 0, rotY: 0, rotZ: -6, scale: 1, opacity: 1 },
    mobileCloud: { xVw: -29, yVh: -24, z: 30, rotZ: -8, scale: 0.8, opacity: 0.96 },
  },
  {
    id: 'receipt-jazzcash',
    filename: 'JazzCash_2500_Slip.jpg',
    collectionLabel: 'Receipts',
    dateLabel: 'Today',
    aspect: 'portrait',
    cloud: { xVw: 33, yVh: -18, z: 0, rotX: 0, rotY: 0, rotZ: 6, scale: 1, opacity: 1 },
    mobileCloud: { xVw: 31, yVh: -23, z: 45, rotZ: 8, scale: 0.8, opacity: 0.96 },
  },
  {
    id: 'error-js',
    filename: 'VSCode_TypeError_JS.png',
    collectionLabel: 'Code & Errors',
    dateLabel: 'Yesterday',
    aspect: 'landscape',
    cloud: { xVw: -29, yVh: 22, z: 0, rotX: 0, rotY: 0, rotZ: 5, scale: 1, opacity: 1 },
    mobileCloud: { xVw: -28, yVh: 25, z: 24, rotZ: 6, scale: 0.84, opacity: 0.95 },
  },
  {
    id: 'dash-revenue',
    filename: 'RevenueBoard_Green.png',
    collectionLabel: 'UI & Design',
    dateLabel: 'Dec 16',
    aspect: 'landscape',
    matchesVisualSearch: true,
    visualScore: 91,
    cloud: { xVw: 29, yVh: 24, z: 0, rotX: 0, rotY: 0, rotZ: -4, scale: 1, opacity: 1 },
    mobileCloud: { xVw: 29, yVh: 24, z: 20, rotZ: -6, scale: 0.84, opacity: 0.95 },
  },
  {
    id: 'poster-hackathon',
    filename: 'Hackathon_Winter26.png',
    collectionLabel: 'Events',
    dateLabel: 'Dec 15',
    aspect: 'portrait',
    cloud: { xVw: -39, yVh: 1, z: 0, rotX: 0, rotY: 0, rotZ: -8, scale: 0.94, opacity: 0.96 },
    mobileCloud: { xVw: 0, yVh: -27, z: -45, rotZ: -3, scale: 0.72, opacity: 0.78 },
  },
  {
    id: 'dash-ops',
    filename: 'OpsMonitor_Dark.png',
    collectionLabel: 'UI & Design',
    dateLabel: 'Dec 14',
    aspect: 'landscape',
    matchesVisualSearch: true,
    visualScore: 88,
    cloud: { xVw: 1, yVh: -33, z: -120, rotX: 14, rotY: -4, rotZ: 3, scale: 0.8, opacity: 0.86 },
    mobileCloud: { xVw: 0, yVh: 31, z: -45, rotZ: 2, scale: 0.8, opacity: 0.84 },
  },
  {
    id: 'receipt-easypaisa',
    filename: 'EasyPaisa_1200.png',
    collectionLabel: 'Receipts',
    dateLabel: 'Dec 12',
    aspect: 'portrait',
    cloud: { xVw: 39, yVh: 5, z: 0, rotX: 0, rotY: 0, rotZ: 7, scale: 0.94, opacity: 0.96 },
  },
  {
    id: 'chat-squad',
    filename: 'WhatsApp_Squad.png',
    collectionLabel: 'Chats',
    dateLabel: 'Dec 11',
    aspect: 'portrait',
    cloud: { xVw: -21, yVh: 39, z: -150, rotX: -12, rotY: 10, rotZ: -8, scale: 0.72, opacity: 0.74 },
  },
  {
    id: 'notes-rrf',
    filename: 'Lecture07_RRF_Notes.png',
    collectionLabel: 'Notes',
    dateLabel: 'Dec 08',
    aspect: 'landscape',
    cloud: { xVw: 15, yVh: -30, z: -180, rotX: 11, rotY: -12, rotZ: 6, scale: 0.74, opacity: 0.72 },
  },
  {
    id: 'poster-pass',
    filename: 'DemoDay_Pass.png',
    collectionLabel: 'Events',
    dateLabel: 'Dec 05',
    aspect: 'portrait',
    cloud: { xVw: 21, yVh: 39, z: -165, rotX: -11, rotY: -9, rotZ: 7, scale: 0.7, opacity: 0.72 },
  },
] as const;

const DEMO_SCREENSHOT_MAP: Record<DemoArtworkVariant, DemoScreenshotItem> =
  DEMO_SCREENSHOTS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<DemoArtworkVariant, DemoScreenshotItem>
  );

/**
 * 2-column x 3-row mixed mobile gallery shown as the phone unlocks inside Chapter 1.
 */
export const PHONE_MIXED_GALLERY: readonly DemoScreenshotItem[] = [
  DEMO_SCREENSHOT_MAP['receipt-jazzcash'],
  DEMO_SCREENSHOT_MAP['dash-pulse'],
  DEMO_SCREENSHOT_MAP['poster-hackathon'],
  DEMO_SCREENSHOT_MAP['dash-revenue'],
  DEMO_SCREENSHOT_MAP['error-js'],
  DEMO_SCREENSHOT_MAP['dash-ops'],
] as const;

export const VISUAL_MATCH_ITEMS: readonly DemoScreenshotItem[] = [
  DEMO_SCREENSHOT_MAP['dash-pulse'],
  DEMO_SCREENSHOT_MAP['dash-revenue'],
  DEMO_SCREENSHOT_MAP['dash-ops'],
] as const;

/**
 * Pixel-locked coordinates measured on public/cards/jazzcash.jpg (1152x864).
 * Card frame bbox: x=413..738 (w=325), y=74..791 (h=717).
 */
export const JAZZCASH_IMAGE_PATH = '/demo/demo-jazzcash.jpg';
export const JAZZCASH_IMAGE_SIZE = { width: 1152, height: 864 } as const;
export const JAZZCASH_SVG_VIEWBOX = '413 74 325 717';
export const JAZZCASH_CARD_BOUNDS = { x: 413, y: 74, width: 325, height: 717 } as const;

interface OcrHighlightBox {
  id: 'amount' | 'tid';
  label: string;
  value: string;
  x: number;
  y: number;
  width: number;
  height: number;
  stroke: string;
  fill: string;
  tagBg: string;
  tagText: string;
  tagX: number;
  tagY: number;
  tagWidth: number;
}

export const JAZZCASH_OCR_HIGHLIGHTS: readonly OcrHighlightBox[] = [
  {
    id: 'amount',
    label: 'Amount',
    value: 'Rs. 2,500',
    x: 494,
    y: 337,
    width: 164,
    height: 45,
    stroke: '#0066FF',
    fill: 'rgba(0, 102, 255, 0.16)',
    tagBg: '#0066FF',
    tagText: '#FFFFFF',
    tagX: 664,
    tagY: 350.5,
    tagWidth: 58,
  },
  {
    id: 'tid',
    label: 'Transaction ID',
    value: '094827165432',
    x: 609,
    y: 560,
    width: 104,
    height: 25,
    stroke: '#059669',
    fill: 'rgba(5, 150, 105, 0.14)',
    tagBg: '#059669',
    tagText: '#FFFFFF',
    tagX: 609,
    tagY: 539,
    tagWidth: 104,
  },
] as const;

interface ReceiptMetaRow {
  label: string;
  value: string;
  highlighted?: 'amount' | 'tid';
}

export const JAZZCASH_RECEIPT_META: readonly ReceiptMetaRow[] = [
  { label: 'Amount', value: 'Rs. 2,500', highlighted: 'amount' },
  { label: 'Transaction ID', value: '094827165432', highlighted: 'tid' },
  { label: 'Recipient', value: 'Ali Hassan' },
  { label: 'Date', value: '15 Dec 2026, 09:14 PM' },
] as const;

export const JS_ERROR_SAMPLE = {
  filename: 'Screenshot_VSCode_TypeError_JS.png',
  editorFile: 'searchEngine.js',
  cleanedQuery: 'javascript error',
  removedStopword: 'wala',
  errorTitle: 'Uncaught TypeError: Cannot read properties of undefined (reading "weight")',
  stackLines: [
    'at rankScreenshots (src/lib/searchEngine.js:42:51)',
    'at Array.map (<anonymous>)',
    'at handleJavaScriptSearch (src/App.tsx:88:19)',
  ],
  signals: [
    {
      label: 'Roman Urdu cleanup',
      detail: 'Strips "wala" to match "javascript error"',
    },
    {
      label: 'Visual layout match',
      detail: 'Recognizes dark editor + terminal stack trace',
    },
    {
      label: 'Dark-mode OCR',
      detail: 'Auto-inverts dark screenshots before reading text',
    },
  ],
} as const;

interface PrivacyPillar {
  title: string;
  description: string;
}

export const PRIVACY_PILLARS: readonly PrivacyPillar[] = [
  {
    title: 'Processed on your device',
    description: 'Visual and text indexing run in your browser once assets load.',
  },
  {
    title: 'Stored locally',
    description: 'Screenshots, OCR text, and search vectors stay in local browser storage.',
  },
  {
    title: 'No cloud uploads',
    description: 'Your screenshots are never sent to a remote backend server.',
  },
] as const;

interface AudiencePersona {
  id: 'developers' | 'finance' | 'designers' | 'students';
  title: string;
  summary: string;
  exampleQuery: string;
  mode: SearchMode;
  modeLabel: string;
}

export const AUDIENCE_PERSONAS: readonly AudiencePersona[] = [
  {
    id: 'developers',
    title: 'Developers & Engineers',
    summary: 'Find dark terminal errors and code snippets instantly.',
    exampleQuery: 'JavaScript wala error',
    mode: 'hybrid',
    modeLabel: 'Hybrid',
  },
  {
    id: 'finance',
    title: 'Finance & Shoppers',
    summary: 'Pull up JazzCash, EasyPaisa, and bank slips by amount.',
    exampleQuery: 'JazzCash payment 2500',
    mode: 'text',
    modeLabel: 'OCR',
  },
  {
    id: 'designers',
    title: 'Designers & Builders',
    summary: 'Search saved UI designs by color or layout.',
    exampleQuery: 'Wo black dashboard design with green buttons',
    mode: 'visual',
    modeLabel: 'Visual',
  },
  {
    id: 'students',
    title: 'Students & Teams',
    summary: 'Surface lecture slides and deadlines in seconds.',
    exampleQuery: 'Hackathon registration deadline',
    mode: 'hybrid',
    modeLabel: 'Hybrid',
  },
] as const;

interface CapabilityCard {
  id: 'hybrid' | 'dark-ocr' | 'collections' | 'duplicates';
  title: string;
  description: string;
  badge: string;
  span?: 'wide';
}

export const CAPABILITY_CARDS: readonly CapabilityCard[] = [
  {
    id: 'hybrid',
    title: 'Hybrid + Roman Urdu Search',
    description: 'Search naturally in English or Roman Urdu.',
    badge: 'RRF Fusion',
    span: 'wide',
  },
  {
    id: 'dark-ocr',
    title: 'Dark-Mode OCR',
    description: 'Reads dark terminals and code screenshots clearly.',
    badge: 'On-Device OCR',
  },
  {
    id: 'collections',
    title: 'Smart Collections',
    description: 'Auto-sorts receipts, code, UI, chats, and notes.',
    badge: '6 Albums',
  },
  {
    id: 'duplicates',
    title: 'Duplicate Studio',
    description: 'Finds exact and near-duplicates to clean in one tap.',
    badge: 'SHA-256 + dHash',
    span: 'wide',
  },
] as const;
