import type { GalleryImageInput } from '../types/screenshot';

/**
 * Generates the built-in 1-Click Demo Pack using the 6 high-resolution studio screenshots
 * in `/demo/*.jpg` so judges and users can test Hybrid, Visual, OCR & Roman Urdu search immediately.
 */

const DEMO_ASSETS: Array<{ path: string; filename: string; hoursAgo: number }> = [
  { path: '/demo/demo-dashboard.jpg', filename: 'Screenshot_PulseMetrics_Dashboard.jpg', hoursAgo: 2 },
  { path: '/demo/demo-jazzcash.jpg', filename: 'Screenshot_JazzCash_2500.jpg', hoursAgo: 5 },
  { path: '/demo/demo-code-error.jpg', filename: 'Screenshot_JS_TypeError.jpg', hoursAgo: 9 },
  { path: '/demo/demo-hackathon.jpg', filename: 'Screenshot_Hackathon_Winter_2026.jpg', hoursAgo: 18 },
  { path: '/demo/demo-easypaisa.jpg', filename: 'Screenshot_EasyPaisa_1200.jpg', hoursAgo: 26 },
  { path: '/demo/demo-lecture.jpg', filename: 'Screenshot_Lecture07_RRF_Notes.jpg', hoursAgo: 38 },
];

export async function generateDemoScreenshots(): Promise<GalleryImageInput[]> {
  const now = Date.now();
  const outputs: GalleryImageInput[] = [];

  for (const asset of DEMO_ASSETS) {
    try {
      const res = await fetch(asset.path);
      if (!res.ok) continue;
      const blob = await res.blob();
      const capturedAt = now - asset.hoursAgo * 3600 * 1000;
      const file = new File([blob], asset.filename, {
        type: blob.type || 'image/jpeg',
        lastModified: capturedAt,
      });
      outputs.push({
        file,
        sourceName: asset.filename,
        capturedAt,
      });
    } catch {
      // Skip if offline/missing
    }
  }

  return outputs;
}
