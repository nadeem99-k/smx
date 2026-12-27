'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import PhotoUploadBox from '@/components/PhotoUploadBox';
import StudioResultCard from '@/components/StudioResultCard';
import GenerationProgressCard from '@/components/GenerationProgressCard';
import {
  AlertIcon,
  BoltIcon,
  CheckIcon,
  ChevronDownIcon,
  ShirtIcon,
  SlidersIcon,
  SparklesIcon,
  WandIcon,
} from '@/components/Icons';
import { deleteClientHistoryItem, saveGeneratedToHistory } from '@/lib/clientHistory';
import {
  OUTFIT_CATEGORIES,
  OUTFIT_OPTIONS,
  QUALITY_MODELS,
} from '@/lib/toolsConfig';

const MODEL_ICONS = {
  'agnes-image-2.5-flash': SparklesIcon,
  'agnes-image-2.1-flash': SlidersIcon,
  'agnes-image-2.0-flash': BoltIcon,
};

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export default function EditOutfitsPage() {
  const router = useRouter();
  const [model, setModel] = useState(QUALITY_MODELS[0].id);
  const [isOutfitPanelOpen, setIsOutfitPanelOpen] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOutfitId, setSelectedOutfitId] = useState(OUTFIT_OPTIONS[0].id);
  const [customStyle, setCustomStyle] = useState('');

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [isGenerating, setIsGenerating] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [resultUrl, setResultUrl] = useState('');
  const [resultHistoryItem, setResultHistoryItem] = useState(null);
  const [isDeletingResult, setIsDeletingResult] = useState(false);
  const [error, setError] = useState(null);

  const timerRef = useRef(null);

  const selectedOutfit =
    OUTFIT_OPTIONS.find((item) => item.id === selectedOutfitId) || OUTFIT_OPTIONS[0];

  const visibleOutfits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OUTFIT_OPTIONS.filter((item) => {
      const catMatch = selectedCategory === 'all' || item.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (isGenerating) {
      const startedAt = Date.now();
      setElapsedSec(0);
      timerRef.current = setInterval(() => {
        setElapsedSec((Date.now() - startedAt) / 1000);
      }, 100);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isGenerating]);

  const handleSelectedFile = (nextFile) => {
    if (!nextFile) return;

    if (!nextFile.type || !nextFile.type.startsWith('image/')) {
      setError({
        message: 'Please select a valid image file (JPEG, PNG, WebP, or GIF).',
        retryable: false,
      });
      return;
    }

    if (nextFile.size > MAX_FILE_SIZE_BYTES) {
      setError({
        message: 'Image is too large. Please upload a file under 10MB.',
        retryable: false,
      });
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(nextFile);
    setPreviewUrl(URL.createObjectURL(nextFile));
    setResultUrl('');
    setResultHistoryItem(null);
    setError(null);
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    setResultUrl('');
    setResultHistoryItem(null);
    setError(null);
    setCustomStyle('');
  };

  const handleGenerate = async () => {
    if (!file || isGenerating) return;

    setIsGenerating(true);
    setError(null);
    setResultUrl('');
    setResultHistoryItem(null);

    const extra = customStyle.trim();
    const combinedPrompt = extra
      ? `${selectedOutfit.prompt}. Style/color detail: ${extra}`
      : selectedOutfit.prompt;

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('mode', 'outfit');
      formData.append('model', model);
      formData.append('prompt', combinedPrompt);

      const res = await fetch('/api/generate', {
        method: 'POST',
        body: formData,
      });

      if (res.status === 401) {
        router.replace('/login');
        return;
      }

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.success) {
        setError({
          message: data?.error || `Generation failed (HTTP ${res.status}).`,
          retryable: Boolean(data?.retryable),
        });
        return;
      }

      const firstImage = Array.isArray(data.images) ? data.images[0] : '';
      if (!firstImage) {
        setError({
          message: 'No image was returned by the server.',
          retryable: true,
        });
        return;
      }

      setResultUrl(firstImage);

      const savedItem = await saveGeneratedToHistory({
        data,
        firstImage,
        mode: 'outfit',
        model,
        prompt: `${selectedOutfit.name}${extra ? ` · ${extra}` : ''}`,
      });

      setResultHistoryItem(savedItem);
    } catch (err) {
      setError({
        message: err?.message || 'Network error. Please try again.',
        retryable: true,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!resultUrl) return;
    const filename = `bra-outfit-${selectedOutfit.id}-${Date.now()}.png`;

    if (resultHistoryItem?.downloadUrl) {
      const link = document.createElement('a');
      link.href = resultHistoryItem.downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    if (resultUrl.startsWith('data:')) {
      const link = document.createElement('a');
      link.href = resultUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    try {
      const res = await fetch(resultUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      window.open(resultUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDeleteResult = async () => {
    if (!resultUrl || isDeletingResult) return;

    if (!resultHistoryItem?.id) {
      setResultUrl('');
      return;
    }

    setIsDeletingResult(true);
    try {
      if (resultHistoryItem.storage !== 'local') {
        const res = await fetch(`/api/history/${resultHistoryItem.id}`, {
          method: 'DELETE',
        });
        if (res.status === 401) {
          router.replace('/login');
          return;
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError({
            message: data?.error || 'Failed to delete image from history.',
            retryable: false,
          });
          return;
        }
      }

      await deleteClientHistoryItem(resultHistoryItem.id).catch(() => {});
      setResultUrl('');
      setResultHistoryItem(null);
    } catch {
      setError({
        message: 'Network error while deleting image.',
        retryable: false,
      });
    } finally {
      setIsDeletingResult(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col px-4 py-5 sm:px-6 sm:py-10">
      <Navbar />

      <div className="vip-glass animate-fade-up space-y-5 rounded-3xl border border-white/80 p-4 shadow-[0_18px_50px_-24px_rgba(124,58,237,0.28)] sm:space-y-6 sm:p-6">
        <div className="flex items-start gap-3.5 border-b border-slate-200/70 pb-4">
          <span className="vip-gradient flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl shadow-[0_10px_24px_-8px_rgba(192,38,211,0.55)]">
            👗
          </span>
          <div className="min-w-0">
            <h2 className="bg-gradient-to-r from-slate-900 via-violet-800 to-rose-600 bg-clip-text text-xl font-bold text-transparent sm:text-2xl">
              Edit Outfits
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Pick from 24+ VIP styles — Short lehnga, Shalwar kameez, Jeans top, Tank top, Short
              shirt, Saaree &amp; more.
            </p>
          </div>
        </div>

        {/* 1. Quality Selector */}
        <section>
          <label className="mb-2 block text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Quality
          </label>
          <div className="flex flex-wrap gap-2">
            {QUALITY_MODELS.map((m) => {
              const selected = model === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModel(m.id)}
                  className={`btn-press inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold sm:text-sm ${
                    selected
                      ? 'vip-gradient text-white shadow-[0_8px_20px_-8px_rgba(192,38,211,0.6)]'
                      : 'border border-white/90 bg-white/80 text-slate-700 shadow-xs hover:border-violet-200 hover:bg-white'
                  }`}
                >
                  <span>{m.badge}</span>
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Photo Upload */}
        <PhotoUploadBox
          file={file}
          previewUrl={previewUrl}
          disabled={isGenerating}
          onSelectFile={handleSelectedFile}
          onReset={handleReset}
        />

        {/* 3. Edit Outfits Toggle Button & Options Panel */}
        <section className="space-y-3">
          <button
            type="button"
            onClick={() => setIsOutfitPanelOpen((prev) => !prev)}
            aria-expanded={isOutfitPanelOpen}
            className="btn-press vip-gradient flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left text-white shadow-[0_12px_28px_-10px_rgba(192,38,211,0.65)]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-xl backdrop-blur-xs">
                {selectedOutfit.sticker}
              </span>
              <div className="min-w-0">
                <span className="block text-sm font-bold tracking-tight">Edit Outfits</span>
                <span className="block truncate text-xs text-white/85">
                  Selected: {selectedOutfit.name}
                </span>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white/20 px-3 py-1.5 text-xs font-semibold backdrop-blur-xs">
              <span>{isOutfitPanelOpen ? 'Hide' : 'Choose'}</span>
              <ChevronDownIcon
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  isOutfitPanelOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {isOutfitPanelOpen && (
            <div className="animate-panel-in space-y-3.5 rounded-3xl border border-violet-200/60 bg-white/60 p-3 shadow-inner sm:p-4">
              {/* Search Bar */}
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">
                  🔍
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search outfit (e.g. lehnga, saree, jeans, bridal)..."
                  className="vip-input w-full rounded-2xl border border-slate-200/90 bg-white/95 py-2.5 pr-16 pl-9 text-xs font-medium text-slate-900 placeholder:text-slate-400 sm:text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-1.5 right-1.5 rounded-xl bg-slate-100 px-2.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-200"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Category Filter Pills */}
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                {OUTFIT_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`btn-press inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                        active
                          ? 'vip-gradient text-white shadow-sm'
                          : 'border border-white/90 bg-white/90 text-slate-700 shadow-xs hover:border-violet-200'
                      }`}
                    >
                      <span>{cat.sticker}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Responsive Outfits Grid */}
              {visibleOutfits.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 py-8 text-center">
                  <p className="text-sm font-semibold text-slate-700">No matching outfits</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                    }}
                    className="mt-2 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-200"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {visibleOutfits.map((outfit) => {
                  const selected = outfit.id === selectedOutfitId;
                  return (
                    <button
                      key={outfit.id}
                      type="button"
                      onClick={() => setSelectedOutfitId(outfit.id)}
                      className={`card-lift group relative flex flex-col items-start rounded-2xl border p-3 text-left ${
                        selected
                          ? 'vip-gradient border-transparent text-white shadow-[0_12px_24px_-10px_rgba(192,38,211,0.65)]'
                          : `bg-gradient-to-br ${outfit.accent || 'from-white to-slate-50 border-slate-200'} bg-white/95 text-slate-900 hover:border-violet-300`
                      }`}
                    >
                      <div className="flex w-full items-start justify-between gap-2">
                        <span
                          className={`sticker-pop flex h-10 w-10 items-center justify-center rounded-xl text-xl shadow-xs ${
                            selected
                              ? 'bg-white/20 backdrop-blur-xs'
                              : 'bg-white/90 ring-1 ring-white'
                          }`}
                        >
                          {outfit.sticker}
                        </span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
                            selected
                              ? 'animate-pop-in bg-white text-fuchsia-700 shadow-xs'
                              : 'border border-slate-300/70 bg-white/70 text-transparent'
                          }`}
                        >
                          <CheckIcon className="h-3 w-3" />
                        </span>
                      </div>
                      <span className="mt-2.5 text-xs font-bold sm:text-sm">{outfit.name}</span>
                      <span
                        className={`mt-1 line-clamp-2 text-[11px] leading-snug ${
                          selected ? 'text-white/85' : 'text-slate-600'
                        }`}
                      >
                        {outfit.desc}
                      </span>
                    </button>
                  );
                })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* 4. Optional Color / Fabric / Style Note */}
        <section>
          <label
            htmlFor="outfit-style-note"
            className="mb-2 block text-xs font-semibold tracking-wider text-slate-500 uppercase"
          >
            Optional Color / Fabric Note
          </label>
          <input
            id="outfit-style-note"
            type="text"
            maxLength={250}
            value={customStyle}
            onChange={(e) => setCustomStyle(e.target.value)}
            placeholder="e.g. red silk with golden embroidery, soft daylight"
            className="vip-input w-full rounded-2xl border border-slate-200/90 bg-white/85 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
          />
        </section>

        {/* Live Generation Progress */}
        <GenerationProgressCard
          isGenerating={isGenerating}
          elapsedSec={elapsedSec}
          label={`Tailoring ${selectedOutfit.name}`}
          sticker={selectedOutfit.sticker}
        />

        {/* 5. Generate Button */}
        <button
          type="button"
          onClick={handleGenerate}
          disabled={!file || isGenerating}
          className={`btn-press btn-shimmer flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(192,38,211,0.65)] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:bg-none disabled:shadow-none ${
            !file || isGenerating ? '' : 'vip-gradient'
          } ${isGenerating ? 'vip-gradient animate-pulse-glow' : ''}`}
        >
          {isGenerating ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              <span>Changing outfit... {elapsedSec.toFixed(1)}s</span>
            </>
          ) : (
            <>
              <span className="text-base leading-none">{selectedOutfit.sticker}</span>
              <span>Generate with {selectedOutfit.name}</span>
            </>
          )}
        </button>

        {/* Error Banner */}
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <span className="inline-flex items-center gap-2">
              <AlertIcon className="h-4 w-4 shrink-0" />
              <span>{error.message}</span>
            </span>
            {error.retryable && file && (
              <button
                type="button"
                onClick={handleGenerate}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {/* 6. Result Viewer */}
        <StudioResultCard
          resultUrl={resultUrl}
          originalUrl={previewUrl}
          historyItem={resultHistoryItem}
          isDeleting={isDeletingResult}
          onDownload={handleDownload}
          onDelete={handleDeleteResult}
        />
      </div>
    </main>
  );
}
