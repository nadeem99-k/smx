'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import { deleteClientHistoryItem, saveClientHistoryItem } from '@/lib/clientHistory';

const MODELS = [
  { id: 'agnes-image-2.5-flash', label: 'Best Quality' },
  { id: 'agnes-image-2.1-flash', label: 'Balanced' },
  { id: 'agnes-image-2.0-flash', label: 'Fast' },
];

const MODES = [
  {
    id: 'bikini',
    title: 'Bikini Mode',
    desc: 'Classic two-piece swimwear style edit.',
    placeholder: 'e.g. red bikini, soft daylight',
  },
  {
    id: 'enhance',
    title: 'NUDE Mode',
    desc: 'HD remaster & enhancement of the original photo.',
    placeholder: 'e.g. soft lighting, cinematic color grading',
  },
];

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export default function HomePage() {
  const router = useRouter();
  const [model, setModel] = useState(MODELS[0].id);
  const [mode, setMode] = useState('enhance');
  const [prompt, setPrompt] = useState('');

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [resultUrl, setResultUrl] = useState('');
  const [resultHistoryItem, setResultHistoryItem] = useState(null);
  const [isDeletingResult, setIsDeletingResult] = useState(false);
  const [error, setError] = useState(null); // { message, retryable }

  const fileInputRef = useRef(null);
  const timerRef = useRef(null);

  const activeMode = MODES.find((m) => m.id === mode) || MODES[1];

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
      setError({ message: 'Please select a valid image file (JPEG, PNG, WebP, or GIF).', retryable: false });
      return;
    }

    if (nextFile.size > MAX_FILE_SIZE_BYTES) {
      setError({ message: 'Image is too large. Please upload a file under 10MB.', retryable: false });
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
    setPrompt('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) handleSelectedFile(dropped);
  };

  const handleGenerate = async () => {
    if (!file || isGenerating) return;

    setIsGenerating(true);
    setError(null);
    setResultUrl('');
    setResultHistoryItem(null);

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('mode', mode);
      formData.append('model', model);
      formData.append('prompt', prompt.trim());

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

      const serverItem = data.historyItem || null;
      let savedItem = serverItem;

      try {
        const localSaved = await saveClientHistoryItem({
          id: serverItem?.id,
          imageSource: serverItem?.imageUrl || firstImage,
          fallbackImageSource: firstImage,
          mode,
          model: data.model || model,
          prompt: prompt.trim(),
          createdAt: serverItem?.createdAt,
          serverSaved: Boolean(serverItem?.id),
        });

        if (!savedItem && localSaved) {
          savedItem = { ...localSaved, storage: 'local' };
        } else if (savedItem) {
          savedItem = { ...savedItem, storage: 'server', hasLocalCopy: Boolean(localSaved) };
        }
      } catch (localSaveErr) {
        console.warn('Skipped browser history copy:', localSaveErr?.message || localSaveErr);
      }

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
    if (resultHistoryItem?.downloadUrl) {
      const link = document.createElement('a');
      link.href = resultHistoryItem.downloadUrl;
      link.download = `bra-${mode}-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    const filename = `bra-${mode}-${Date.now()}.png`;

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
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col px-4 py-6 sm:px-6 sm:py-10">
      <Navbar />

      <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        {/* 1. Quality Selector */}
        <section>
          <label className="mb-2 block text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Quality
          </label>
          <div className="flex flex-wrap gap-2">
            {MODELS.map((m) => {
              const selected = model === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModel(m.id)}
                  className={`rounded-full px-3.5 py-2 text-sm font-medium transition ${
                    selected
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Mode Cards */}
        <section>
          <label className="mb-2 block text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Edit Mode
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {MODES.map((m) => {
              const selected = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                    selected
                      ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-sm font-semibold">{m.title}</span>
                  <span
                    className={`mt-1 text-xs leading-relaxed ${
                      selected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {m.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Photo Upload Box */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <label className="block text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Source Photo
            </label>
            {file && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-900 hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleSelectedFile(e.target.files?.[0])}
          />

          <div
            onClick={() => !isGenerating && fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`relative flex min-h-56 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition ${
              isDragging
                ? 'border-slate-900 bg-slate-100'
                : previewUrl
                ? 'border-slate-200 bg-slate-50'
                : 'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100'
            }`}
          >
            {previewUrl ? (
              <div className="flex w-full flex-col items-center gap-3 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Uploaded preview"
                  className="max-h-80 w-auto rounded-lg object-contain shadow-xs"
                />
                <span className="text-xs text-slate-500">
                  {file?.name} · {(file?.size / 1024 / 1024).toFixed(2)} MB (click to change)
                </span>
              </div>
            ) : (
              <div className="px-4 py-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Click or drag &amp; drop an image here
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  PNG, JPG, WebP, or GIF · Max 10MB
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 4. Optional 1-Line Prompt Input */}
        <section>
          <label
            htmlFor="custom-prompt"
            className="mb-2 block text-xs font-semibold tracking-wider text-slate-500 uppercase"
          >
            Optional Style Note
          </label>
          <input
            id="custom-prompt"
            type="text"
            maxLength={300}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={activeMode.placeholder}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
          />
        </section>

        {/* 5. Generate Button */}
        <button
          type="button"
          onClick={handleGenerate}
          disabled={!file || isGenerating}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isGenerating ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              <span>Generating... {elapsedSec.toFixed(1)}s</span>
            </>
          ) : (
            <span>Generate with {activeMode.title}</span>
          )}
        </button>

        {/* Error Banner */}
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <span>{error.message}</span>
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
        {resultUrl && (
          <section className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Generated Result</h2>
                {resultHistoryItem && (
                  <p className="text-xs text-slate-500">
                    Saved automatically to{' '}
                    <Link href="/history" className="font-medium text-slate-900 underline underline-offset-2">
                      History
                    </Link>
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 shadow-xs transition hover:bg-slate-50"
                >
                  Download Image
                </button>
                <button
                  type="button"
                  onClick={handleDeleteResult}
                  disabled={isDeletingResult}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  {isDeletingResult ? 'Deleting...' : 'Delete Image'}
                </button>
              </div>
            </div>

            <div className="flex justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resultUrl}
                alt="Generated result"
                className="max-h-[32rem] w-auto rounded-lg object-contain shadow-xs"
              />
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
