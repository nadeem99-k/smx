'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { LogOutIcon } from '@/components/Icons';

const NAV_ITEMS = [
  { href: '/', label: 'Studio', sticker: '✨' },
  { href: '/outfits', label: 'Edit Outfits', sticker: '👗' },
  { href: '/emoji-remove', label: 'Mask / Emoji', sticker: '🧼' },
  { href: '/history', label: 'History', sticker: '🖼️' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.replace('/login');
      router.refresh();
    }
  };

  return (
    <header className="vip-glass animate-fade-up mb-5 rounded-3xl border border-white/80 p-3.5 shadow-[0_12px_35px_-18px_rgba(124,58,237,0.3)] sm:mb-6 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="group inline-flex min-w-0 items-center gap-3">
          <span className="vip-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-extrabold tracking-wider text-white shadow-[0_8px_20px_-6px_rgba(192,38,211,0.55)] transition duration-200 group-hover:scale-105">
            BRA
          </span>
          <div className="min-w-0">
            <h1 className="truncate bg-gradient-to-r from-slate-900 via-violet-800 to-rose-600 bg-clip-text text-lg font-bold leading-tight tracking-tight text-transparent sm:text-xl">
              BRA Studio
            </h1>
            <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">
              VIP AI Photo &amp; Style Studio ✨
            </p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Ready
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="btn-press inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-200/80 bg-rose-50/90 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
          >
            <LogOutIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{loggingOut ? 'Logging out...' : 'Logout'}</span>
          </button>
        </div>
      </div>

      <nav
        aria-label="Primary navigation"
        className="no-scrollbar mt-3.5 flex items-center gap-2 overflow-x-auto border-t border-slate-200/60 pt-3"
      >
        {NAV_ITEMS.map(({ href, label, sticker }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`btn-press group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl px-3.5 py-2 text-xs font-semibold sm:text-sm ${
                active
                  ? 'vip-gradient text-white shadow-[0_8px_20px_-8px_rgba(192,38,211,0.65)]'
                  : 'border border-white/90 bg-white/75 text-slate-700 shadow-xs hover:border-violet-200 hover:bg-white hover:text-violet-900'
              }`}
            >
              <span className="sticker-pop text-base leading-none">{sticker}</span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
