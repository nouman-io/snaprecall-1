import { CheckCircle2, CopyCheck, ShieldCheck, Trash2 } from 'lucide-react';
import { useObjectUrl } from '../../hooks/useObjectUrl';
import type { DuplicateCluster, ScreenshotRecord } from '../../types/screenshot';

interface DuplicateStudioProps {
  clusters: DuplicateCluster[];
  onCleanCluster: (deleteIds: string[]) => void;
  onOpenLightbox: (screenshot: ScreenshotRecord) => void;
}

function DuplicateMemberTile({
  item,
  isKeep,
  onOpen,
}: {
  item: ScreenshotRecord;
  isKeep: boolean;
  onOpen: () => void;
}) {
  const url = useObjectUrl(item.thumbBlob, item.id);
  return (
    <div
      onClick={onOpen}
      className={`rounded-2xl overflow-hidden border bg-white cursor-pointer transition-colors ${
        isKeep ? 'border-[#059669]/60' : 'border-[#E2E8F0] hover:border-[#DC2626]/50'
      }`}
    >
      <div className="relative aspect-[4/3] bg-[#F1F5F9] flex items-center justify-center p-1.5">
        {url && <img src={url} alt={item.filename} className="w-full h-full object-contain" />}
        <span
          className={`absolute top-2 left-2 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
            isKeep
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#059669]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
          }`}
        >
          {isKeep ? 'Keep Best' : 'Duplicate'}
        </span>
      </div>
      <div className="p-2.5 text-[11px] space-y-0.5 border-t border-[#E2E8F0] bg-white">
        <p className="text-[#0F172A] font-semibold truncate" title={item.filename}>
          {item.filename}
        </p>
        <p className="text-[#475569] tabular-nums">
          {item.width}×{item.height} • {(item.fileSize / 1024).toFixed(0)} KB
        </p>
      </div>
    </div>
  );
}

export function DuplicateStudio({
  clusters,
  onCleanCluster,
  onOpenLightbox,
}: DuplicateStudioProps) {
  if (clusters.length === 0) {
    return (
      <div className="rounded-[26px] border border-[#E2E8F0] bg-white/95 p-12 text-center max-w-xl mx-auto my-8 space-y-3 shadow-[0_14px_36px_-22px_rgba(15,23,42,0.12)]">
        <div className="w-12 h-12 rounded-2xl bg-[#059669]/10 border border-[#059669]/25 flex items-center justify-center mx-auto text-[#059669]">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="font-serif-editorial text-3xl text-[#0F172A]">Zero duplicates found</h2>
        <p className="text-xs text-[#475569] leading-relaxed">
          Your screenshot library is clean. SnapRecall checks exact SHA-256 hashes, 64-bit dHash
          perceptual similarity, and CLIP semantic vectors (≥ 95%).
        </p>
      </div>
    );
  }

  const totalExtra = clusters.reduce((sum, c) => sum + (c.members.length - 1), 0);

  return (
    <div className="space-y-6 pb-24 sm:pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
        <div>
          <h2 className="font-serif-editorial text-3xl text-[#0F172A] flex items-center gap-2">
            <CopyCheck className="w-6 h-6 text-[#0066FF]" />
            Duplicate <span className="italic text-[#0066FF]">Cleanup Studio</span>
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Found {clusters.length} duplicate {clusters.length === 1 ? 'group' : 'groups'} ({totalExtra}{' '}
            redundant {totalExtra === 1 ? 'copy' : 'copies'}). Highest-resolution original is marked{' '}
            <span className="text-[#059669] font-semibold">Keep Best</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const allRemovable = clusters.flatMap((c) =>
              c.members.filter((m) => m.id !== c.recommendedKeepId).map((m) => m.id)
            );
            onCleanCluster(allRemovable);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-xs font-semibold transition cursor-pointer"
        >
          <Trash2 className="w-4 h-4" /> Clean All ({totalExtra})
        </button>
      </div>

      <div className="space-y-4">
        {clusters.map((cluster) => {
          const removableIds = cluster.members
            .filter((m) => m.id !== cluster.recommendedKeepId)
            .map((m) => m.id);

          return (
            <section
              key={cluster.id}
              className="rounded-[22px] bg-white/95 border border-[#E2E8F0] p-5 space-y-4 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.1)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0066FF]/12 border border-[#0066FF]/30 text-[#0052CC] font-semibold capitalize">
                    {cluster.matchType} Match • {Math.round(cluster.similarity * 100)}%
                  </span>
                  <span className="text-[#475569]">{cluster.members.length} screenshots</span>
                </div>

                <button
                  type="button"
                  onClick={() => onCleanCluster(removableIds)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F1F5F9] hover:bg-[#FEF2F2] border border-[#E2E8F0] hover:border-[#FECACA] text-xs font-medium text-[#0F172A] hover:text-[#DC2626] transition cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
                  Keep Best &amp; Remove {removableIds.length}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {cluster.members.map((member) => (
                  <DuplicateMemberTile
                    key={member.id}
                    item={member}
                    isKeep={member.id === cluster.recommendedKeepId}
                    onOpen={() => onOpenLightbox(member)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
