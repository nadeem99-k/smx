'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  CheckIcon,
  DownloadIcon,
  EyeIcon,
  TrashIcon,
} from '@/components/Icons';

export default function StudioResultCard({
  resultUrl,
  originalUrl,
  historyItem,
  isDeleting = false,
  onDownload,
  onDelete,
}) {
  const [viewMode, setViewMode] = useState('result'); // 'result' | 'original' | 'split'
  const [splitPos, setSplitPos] = useState(50);

  if (!resultUrl) return null;

  const canCompare = Boolean(originalUrl);

  return (
    <section className="animate-fade-up space-y-3 border-t border-slate-200/70 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Generated Result</h2>
          {historyItem && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <CheckIcon className="h-3.5 w-3.5" />
              <span>
                Saved to{' '}
                <Link
                  href="/history"
                  className="font-semibold underline underline-offset-2 hover:text-emerald-900"
                >
                  History
                </Link>
              </span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCompare && (
            <div className="inline-flex rounded-xl border border-slate-200/90 bg-slate-100/80 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('result')}
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  viewMode === 'result'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Result
              </button>
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                  viewMode === 'split'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <EyeIcon className="h-3 w-3" />
                <span>Split</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('original')}
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  viewMode === 'original'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Original
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onDownload}
            className="btn-press vip-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-[0_8px_18px_-8px_rgba(192,38,211,0.55)]"
          >
            <DownloadIcon className="h-3.5 w-3.5" />
            <span>Download</span>
          </button>

          <button
            type="button"
            onClick={onDelete}
            disabled={isDeleting}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
          </button>
        </div>
      </div>

      {viewMode === 'split' && canCompare ? (
        <div className="animate-pop-in space-y-2.5">
          <div className="relative mx-auto flex max-w-full justify-center overflow-hidden rounded-3xl border border-violet-200/70 bg-slate-900/5 p-2 shadow-sm">
            <div className="relative inline-block overflow-hidden rounded-2xl">
              {/* Base: Result */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resultUrl}
                alt="Generated result"
                className="block max-h-[32rem] w-auto select-none object-contain"
              />

              {/* Overlay: Original clipped */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={originalUrl}
                  alt="Original photo"
                  className="block h-full w-full select-none object-cover"
                />
              </div>

              {/* Divider handle */}
              <div
                className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.45)]"
                style={{ left: `${splitPos}%` }}
              >
                <span className="vip-gradient absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-md">
                  ↔
                </span>
              </div>

              <span className="absolute top-3 left-3 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                Original
              </span>
              <span className="vip-gradient absolute top-3 right-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                ✨ Result
              </span>

              <input
                type="range"
                min={0}
                max={100}
                value={splitPos}
                onChange={(e) => setSplitPos(Number(e.target.value))}
                aria-label="Compare original and generated image"
                className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
              />
            </div>
          </div>
          <p className="text-center text-[11px] font-medium text-slate-500">
            Drag left or right on the image to compare Original vs Result
          </p>
        </div>
      ) : (
        <div className="animate-pop-in relative flex justify-center overflow-hidden rounded-3xl border border-violet-200/70 bg-gradient-to-br from-white via-violet-50/40 to-rose-50/40 p-3 shadow-sm">
          <span
            className={`absolute top-3.5 left-3.5 rounded-full px-3 py-1 text-[11px] font-semibold text-white shadow-sm ${
              viewMode === 'original' && canCompare ? 'bg-slate-900/80' : 'vip-gradient'
            }`}
          >
            {viewMode === 'original' && canCompare ? '📷 Original' : '✨ Result'}
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={`${viewMode}-${resultUrl}`}
            src={viewMode === 'original' && canCompare ? originalUrl : resultUrl}
            alt={viewMode === 'original' ? 'Original photo' : 'Generated result'}
            className="animate-pop-in max-h-[32rem] w-auto rounded-2xl object-contain shadow-sm"
          />
        </div>
      )}
    </section>
  );
}
