'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';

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
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <Link href="/" className="inline-flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold tracking-wider text-white">
            BRA
          </span>
          <div>
            <h1 className="text-xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-2xl">
              BRA
            </h1>
            <p className="text-xs text-slate-500">Instant photo editing &amp; enhancement</p>
          </div>
        </Link>
      </div>

      <nav className="flex items-center gap-2">
        <Link
          href="/"
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
            pathname === '/'
              ? 'bg-slate-900 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          Studio
        </Link>
        <Link
          href="/history"
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
            pathname === '/history'
              ? 'bg-slate-900 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          History
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
        >
          {loggingOut ? 'Logging out...' : 'Logout'}
        </button>
      </nav>
    </header>
  );
}
