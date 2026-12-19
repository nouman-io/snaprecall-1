import { Layers } from 'lucide-react';
import { useMemo } from 'react';
import { useObjectUrl } from '../../hooks/useObjectUrl';
import { COLLECTION_LIST } from '../../lib/intelligence';
import type { CollectionSlug, ScreenshotRecord } from '../../types/screenshot';

interface CollectionsViewProps {
  screenshots: ScreenshotRecord[];
  onSelectCollection: (slug: CollectionSlug) => void;
}

function CoverThumb({ blob, coverId }: { blob?: Blob; coverId?: string }) {
  const url = useObjectUrl(blob, coverId);
  if (!url) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#F1F5F9] text-[#94A3B8]">
        <Layers className="w-8 h-8" />
      </div>
    );
  }
  return <img src={url} alt="" className="w-full h-full object-contain p-2" />;
}

export function CollectionsView({ screenshots, onSelectCollection }: CollectionsViewProps) {
  const cards = useMemo(() => {
    return COLLECTION_LIST.map((meta) => {
      const items = screenshots.filter((s) => s.collections.includes(meta.slug));
      return { meta, count: items.length, cover: items[0]?.thumbBlob, coverId: items[0]?.id };
    });
  }, [screenshots]);

  return (
    <div className="space-y-6 pb-24 sm:pb-8">
      <div className="border-b border-[#E2E8F0] pb-3">
        <h2 className="font-serif-editorial text-3xl text-[#0F172A]">
          Automatic <span className="italic text-[#0066FF]">Smart Collections</span>
        </h2>
        <p className="text-xs text-[#475569] mt-1">
          Screenshots are automatically organized on-device using Zero-Shot CLIP + OCR keyword rules.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map(({ meta, count, cover, coverId }) => (
          <button
            key={meta.slug}
            type="button"
            onClick={() => onSelectCollection(meta.slug)}
            className="text-left rounded-[22px] overflow-hidden bg-white hover:bg-[#FAFBFD] border border-[#E2E8F0] hover:border-[#0066FF]/50 transition-colors group cursor-pointer flex flex-col shadow-[0_8px_24px_-16px_rgba(15,23,42,0.12)]"
          >
            <div className="aspect-[16/9] bg-[#F1F5F9] overflow-hidden relative flex items-center justify-center">
              <CoverThumb blob={cover} coverId={coverId} />
              <span
                className={`absolute top-3 right-3 text-xs px-2.5 py-0.5 rounded-full border font-semibold bg-white/95 ${meta.accentClass}`}
              >
                {count} {count === 1 ? 'item' : 'items'}
              </span>
            </div>
            <div className="p-4 space-y-1 border-t border-[#E2E8F0]">
              <h3 className="font-semibold text-[#0F172A] group-hover:text-[#0066FF] transition-colors">
                {meta.label}
              </h3>
              <p className="text-xs text-[#475569] line-clamp-2">{meta.description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
