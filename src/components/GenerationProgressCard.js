'use client';

export default function GenerationProgressCard({
  isGenerating,
  elapsedSec = 0,
  label = 'Creating your image',
  sticker = '✨',
}) {
  if (!isGenerating) return null;

  // Smooth asymptotic progress (0% -> ~92% calmly, never jumps or loops weirdly)
  const percent = Math.min(92, Math.max(4, Math.round(94 * (1 - Math.exp(-elapsedSec / 12)))));

  const stage =
    elapsedSec < 3
      ? 'Preparing photo...'
      : elapsedSec < 10
      ? 'Applying AI transformation...'
      : elapsedSec < 20
      ? 'Blending lighting & fine details...'
      : 'Finalizing high-resolution output...';

  return (
    <div className="animate-panel-in overflow-hidden rounded-2xl border border-violet-200/70 bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="vip-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg text-white">
            {sticker}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">{label}</p>
            <p className="truncate text-xs font-medium text-slate-500">{stage}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-xs font-bold text-violet-700">{percent}%</span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700">
            {elapsedSec.toFixed(1)}s
          </span>
        </div>
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className="vip-gradient h-full rounded-full transition-[width] duration-300 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
