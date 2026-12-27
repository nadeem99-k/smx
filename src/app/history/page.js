'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import {
  deleteClientHistoryItem,
  listClientHistoryItems,
  mergeHistoryItems,
} from '@/lib/clientHistory';

const MODE_LABELS = {
  bikini: 'Bikini Mode',
  enhance: 'NUDE Mode',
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
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-6 sm:px-6 sm:py-10">
      <Navbar />

      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Images History</h2>
            <p className="text-xs text-slate-500">
              {items.length} saved {items.length === 1 ? 'image' : 'images'}
            </p>
          </div>
          <button
            type="button"
            onClick={loadHistory}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
            <span>Loading saved images...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-medium text-slate-700">No saved images yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Every image you generate will be saved here automatically.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              Go to Studio
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
              >
                <button
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  className="group relative aspect-square w-full overflow-hidden bg-slate-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.prompt || 'Saved generated image'}
                    className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.02]"
                  />
                </button>

                <div className="flex flex-1 flex-col gap-3 p-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-white">
                        {MODE_LABELS[item.mode] || item.mode || 'Image'}
                      </span>
                      {item.sizeBytes > 0 && (
                        <span className="text-[11px] text-slate-500">
                          {formatSize(item.sizeBytes)}
                        </span>
                      )}
                    </div>
                    {item.prompt && (
                      <p className="line-clamp-2 text-xs text-slate-700" title={item.prompt}>
                        {item.prompt}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400">{formatDate(item.createdAt)}</p>
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-2">
                    <a
                      href={item.downloadUrl}
                      download={item.filename || `bra-${item.mode || 'image'}.png`}
                      className="flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-100"
                    >
                      Download
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      disabled={deletingId === item.id}
                      className="flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                    >
                      {deletingId === item.id ? 'Deleting...' : 'Delete'}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {MODE_LABELS[previewItem.mode] || previewItem.mode || 'Image'}
                </p>
                <p className="text-xs text-slate-500">{formatDate(previewItem.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-50 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewItem.imageUrl}
                alt={previewItem.prompt || 'Preview'}
                className="max-h-[65vh] w-auto rounded-lg object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
              <p className="max-w-md truncate text-xs text-slate-600">
                {previewItem.prompt || 'No custom prompt note'}
              </p>
              <div className="flex items-center gap-2">
                <a
                  href={previewItem.downloadUrl}
                  download={previewItem.filename || `bra-${previewItem.mode || 'image'}.png`}
                  className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => handleDelete(previewItem)}
                  disabled={deletingId === previewItem.id}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  {deletingId === previewItem.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
