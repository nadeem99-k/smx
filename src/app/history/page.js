'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import { DownloadIcon, RotateCcwIcon, TrashIcon } from '@/components/Icons';
import {
  deleteClientHistoryItem,
  listClientHistoryItems,
  mergeHistoryItems,
} from '@/lib/clientHistory';
import { MODE_LABELS } from '@/lib/prompts';

const MODE_STICKERS = {
  bikini: '👙',
  enhance: '✨',
  outfit: '👗',
  emoji_remove: '🧼',
};

function formatDate(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleString();
  } catch {
    return isoString;
  }
}

function formatSize(bytes) {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export default function HistoryPage() {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const objectUrlsRef = useRef([]);

  const revokeObjectUrls = useCallback(() => {
    for (const url of objectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    objectUrlsRef.current = [];
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [serverResult, localItems] = await Promise.all([
        fetch('/api/history', { cache: 'no-store' })
          .then(async (res) => {
            if (res.status === 401) {
              return { unauthorized: true, items: [] };
            }
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data?.success) {
              return { error: data?.error || 'Failed to load server history.', items: [] };
            }
            return { items: Array.isArray(data.items) ? data.items : [] };
          })
          .catch(() => ({ error: 'Could not reach server history.', items: [] })),
        listClientHistoryItems().catch(() => []),
      ]);

      if (serverResult.unauthorized) {
        for (const item of localItems) {
          if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
        }
        router.replace('/login');
        return;
      }

      revokeObjectUrls();
      const merged = mergeHistoryItems(serverResult.items, localItems);
      objectUrlsRef.current = merged
        .filter((item) => item.objectUrl)
        .map((item) => item.objectUrl);

      setItems(merged);
      if (serverResult.error && merged.length === 0) {
        setError(serverResult.error);
      }
    } catch {
      setError('Network error while loading history.');
    } finally {
      setLoading(false);
    }
  }, [revokeObjectUrls, router]);

  useEffect(() => {
    loadHistory();
    return () => revokeObjectUrls();
  }, [loadHistory, revokeObjectUrls]);

  const handleDelete = async (itemToDelete) => {
    const id = typeof itemToDelete === 'string' ? itemToDelete : itemToDelete?.id;
    const isLocalOnly = itemToDelete?.storage === 'local' && !itemToDelete?.serverSaved;
    if (!id || deletingId) return;
    const confirmed = window.confirm('Delete this image from history permanently?');
    if (!confirmed) return;

    setDeletingId(id);
    setError('');
    try {
      if (!isLocalOnly) {
        const res = await fetch(`/api/history/${id}`, { method: 'DELETE' });
        if (res.status === 401) {
          router.replace('/login');
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok && res.status !== 404) {
          setError(data?.error || 'Failed to delete image.');
          return;
        }
      }

      await deleteClientHistoryItem(id).catch(() => {});

      if (itemToDelete?.objectUrl) {
        URL.revokeObjectURL(itemToDelete.objectUrl);
        objectUrlsRef.current = objectUrlsRef.current.filter(
          (url) => url !== itemToDelete.objectUrl
        );
      }

      setItems((prev) => prev.filter((item) => item.id !== id));
      if (previewItem?.id === id) setPreviewItem(null);
    } catch {
      setError('Network error while deleting image.');
    } finally {
      setDeletingId('');
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-5 sm:px-6 sm:py-10">
      <Navbar />

      <div className="vip-glass animate-fade-up space-y-5 rounded-3xl border border-white/80 p-4 shadow-[0_18px_50px_-24px_rgba(124,58,237,0.28)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
          <div className="flex items-center gap-3">
            <span className="vip-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xl shadow-[0_10px_24px_-8px_rgba(192,38,211,0.55)]">
              🖼️
            </span>
            <div>
              <h2 className="bg-gradient-to-r from-slate-900 via-violet-800 to-rose-600 bg-clip-text text-lg font-bold text-transparent sm:text-xl">
                Images History
              </h2>
              <p className="text-xs font-medium text-slate-500">
                {items.length} saved {items.length === 1 ? 'image' : 'images'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadHistory}
            disabled={loading}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-violet-200/80 bg-white/85 px-3.5 py-2 text-xs font-semibold text-violet-900 shadow-xs hover:bg-violet-50 disabled:opacity-60"
          >
            <RotateCcwIcon className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2.5 py-16 text-sm font-medium text-slate-600">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-violet-200 border-t-violet-600" />
            <span>Loading saved images...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <span className="animate-float mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500/15 via-fuchsia-500/15 to-rose-500/15 text-3xl ring-1 ring-violet-200/70">
              🖼️
            </span>
            <p className="text-sm font-bold text-slate-800">No saved images yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Every image you generate will be saved here automatically.
            </p>
            <Link
              href="/"
              className="btn-press vip-gradient btn-shimmer mt-5 inline-flex items-center gap-1.5 rounded-2xl px-5 py-2.5 text-xs font-bold text-white shadow-[0_10px_24px_-8px_rgba(192,38,211,0.6)]"
            >
              <span>✨</span>
              <span>Go to Studio</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <article
                key={item.id}
                className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-white/90 bg-white/85 shadow-xs hover:border-violet-200"
              >
                <button
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  className="relative aspect-square w-full overflow-hidden bg-slate-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.prompt || 'Saved generated image'}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="vip-gradient absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                    <span>{MODE_STICKERS[item.mode] || '✨'}</span>
                    <span>{MODE_LABELS[item.mode] || item.mode || 'Image'}</span>
                  </span>
                </button>

                <div className="flex flex-1 flex-col gap-3 p-3.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>{formatDate(item.createdAt)}</span>
                      {item.sizeBytes > 0 && (
                        <span className="rounded-md bg-violet-50 px-1.5 py-0.5 font-semibold text-violet-700">
                          {formatSize(item.sizeBytes)}
                        </span>
                      )}
                    </div>
                    {item.prompt && (
                      <p className="line-clamp-2 text-xs font-medium text-slate-700" title={item.prompt}>
                        {item.prompt}
                      </p>
                    )}
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-2">
                    <a
                      href={item.downloadUrl}
                      download={item.filename || `bra-${item.mode || 'image'}.png`}
                      className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-200/80 bg-violet-50/90 px-2.5 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-100"
                    >
                      <DownloadIcon className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      disabled={deletingId === item.id}
                      className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                      <span>{deletingId === item.id ? 'Deleting...' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="animate-pop-in flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/20 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="vip-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm text-white">
                  {MODE_STICKERS[previewItem.mode] || '✨'}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {MODE_LABELS[previewItem.mode] || previewItem.mode || 'Image'}
                  </p>
                  <p className="text-xs text-slate-500">{formatDate(previewItem.createdAt)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="btn-press rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-auto bg-gradient-to-br from-violet-50/40 via-slate-50 to-rose-50/40 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewItem.imageUrl}
                alt={previewItem.prompt || 'Preview'}
                className="max-h-[65vh] w-auto rounded-2xl object-contain shadow-md"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3.5">
              <p className="max-w-md truncate text-xs text-slate-600">
                {previewItem.prompt || 'No custom note'}
              </p>
              <div className="flex items-center gap-2">
                <a
                  href={previewItem.downloadUrl}
                  download={previewItem.filename || `bra-${previewItem.mode || 'image'}.png`}
                  className="btn-press vip-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm"
                >
                  <DownloadIcon className="h-3.5 w-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleDelete(previewItem)}
                  disabled={deletingId === previewItem.id}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                  <span>{deletingId === previewItem.id ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
