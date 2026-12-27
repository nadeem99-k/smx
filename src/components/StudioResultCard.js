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
  const [showOriginal, setShowOriginal] = useState(false);

  if (!resultUrl) return null;

  const displayedSrc = showOriginal && originalUrl ? originalUrl : resultUrl;

  return (
    <section className="animate-fade-up space-y-3 border-t border-slate-100 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Generated Result</h2>
          {historyItem && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-emerald-700">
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
          {originalUrl && (
            <button
              type="button"
              onClick={() => setShowOriginal((prev) => !prev)}
              className={`btn-press inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                showOriginal
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <EyeIcon className="h-3.5 w-3.5" />
              <span>{showOriginal ? 'Show Result' : 'Compare'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDownload}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50/90 px-3.5 py-2 text-xs font-semibold text-violet-900 shadow-xs hover:bg-violet-100"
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

      <div className="animate-pop-in relative flex justify-center overflow-hidden rounded-3xl border border-violet-200/70 bg-gradient-to-br from-white via-violet-50/40 to-rose-50/40 p-3 shadow-sm">
        <span className="vip-gradient absolute top-3.5 left-3.5 rounded-full px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
          {showOriginal && originalUrl ? '📷 Original' : '✨ Result'}
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={displayedSrc}
          src={displayedSrc}
          alt={showOriginal ? 'Original photo' : 'Generated result'}
          className="animate-pop-in max-h-[32rem] w-auto rounded-xl object-contain shadow-sm"
        />
      </div>
    </section>
  );
}
