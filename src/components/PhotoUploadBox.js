'use client';

import { useRef, useState } from 'react';
import { RotateCcwIcon, UploadIcon } from '@/components/Icons';

export default function PhotoUploadBox({
  label = 'Source Photo',
  file,
  previewUrl,
  disabled = false,
  onSelectFile,
  onReset,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleResetClick = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
    onReset?.();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) onSelectFile?.(dropped);
  };

  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold tracking-wider text-slate-500 uppercase">
          {label}
        </label>
        {file && (
          <button
            type="button"
            onClick={handleResetClick}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            <RotateCcwIcon className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onSelectFile?.(e.target.files?.[0])}
      />

      <div
        onClick={() => !disabled && fileInputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`group relative flex min-h-48 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed transition-all duration-200 sm:min-h-56 ${
          isDragging
            ? 'scale-[1.01] border-violet-500 bg-violet-50/70 shadow-md'
            : previewUrl
            ? 'border-violet-200/80 bg-white/70'
            : 'border-violet-200 bg-gradient-to-br from-white/80 via-fuchsia-50/35 to-sky-50/50 hover:border-violet-400 hover:from-white hover:to-violet-50/50'
        } ${disabled ? 'cursor-not-allowed opacity-75' : ''}`}
      >
        {previewUrl ? (
          <div className="animate-pop-in flex w-full flex-col items-center gap-3 p-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Uploaded preview"
              className="max-h-72 w-auto rounded-xl object-contain shadow-sm sm:max-h-80"
            />
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-xs">
              <UploadIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{file?.name}</span>
              <span className="shrink-0 text-slate-400">
                · {(file?.size / 1024 / 1024).toFixed(2)} MB
              </span>
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center px-4 py-9 text-center sm:py-11">
            <span className="animate-float mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/15 via-fuchsia-500/15 to-rose-500/15 text-2xl shadow-sm ring-1 ring-violet-200/70">
              📸
            </span>
            <p className="text-sm font-semibold text-slate-800">
              Tap or drag &amp; drop your photo
            </p>
            <p className="mt-1 text-xs text-slate-500">
              PNG, JPG, WebP, or GIF · Max 10MB
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
