'use client';

export default function GenerationProgressCard({
  isGenerating,
  elapsedSec = 0,
  label = 'Creating your image',
  sticker = '✨',
}) {
  if (!isGenerating) return null;

  const stage =
    elapsedSec < 3
      ? 'Preparing photo...'
      : elapsedSec < 10
      ? 'Applying AI transformation...'
      : elapsedSec < 20
      ? 'Blending lighting & fine details...'
      : 'Finalizing high-resolution output...';

  return (
    <div className="animate-panel-in overflow-hidden rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-50/90 via-white to-rose-50/90 p-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="vip-gradient animate-pulse-glow flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg text-white">
            {sticker}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">{label}</p>
            <p className="truncate text-xs font-medium text-violet-700">{stage}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-white px-3 py-1 font-mono text-xs font-bold text-slate-800 shadow-xs ring-1 ring-violet-200/70">
          {elapsedSec.toFixed(1)}s
        </span>
      </div>

      <div className="relative mt-3 h-1.5 w-full overflow-hidden rounded-full bg-violet-100">
        <div className="vip-gradient animate-progress-bar h-full w-1/3 rounded-full" />
      </div>
    </div>
  );
}
