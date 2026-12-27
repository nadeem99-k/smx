'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [view, setView] = useState('login'); // 'login' | 'forgot'

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [resetUsername, setResetUsername] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetConfigured, setResetConfigured] = useState(true);

  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const openForgotPassword = async () => {
    setError('');
    setSuccessMessage('');
    setResetUsername(username.trim());
    setView('forgot');
    try {
      const res = await fetch('/api/auth/reset-password', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (typeof data?.configured === 'boolean') {
        setResetConfigured(data.configured);
      }
    } catch {
      // ignore check error; POST will surface any real failure
    }
  };

  const backToLogin = () => {
    setError('');
    setRecoveryCode('');
    setNewPassword('');
    setConfirmPassword('');
    setView('login');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    setError('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.success) {
        setError(data?.error || 'Invalid login credentials.');
        return;
      }

      router.replace('/');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    setError('');
    setSuccessMessage('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: resetUsername.trim(),
          recoveryCode: recoveryCode.trim(),
          newPassword,
          confirmPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.success) {
        setError(data?.error || 'Failed to reset password.');
        return;
      }

      setUsername(resetUsername.trim());
      setPassword('');
      setRecoveryCode('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage(data?.message || 'Password reset successfully. Please log in.');
      setView('login');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="vip-glass animate-fade-up rounded-3xl border border-white/80 p-6 shadow-[0_20px_55px_-24px_rgba(124,58,237,0.35)] sm:p-8">
        <div className="mb-6 text-center">
          <div className="vip-gradient animate-float mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl text-base font-extrabold tracking-wider text-white shadow-[0_12px_26px_-8px_rgba(192,38,211,0.6)]">
            BRA
          </div>
          <h1 className="bg-gradient-to-r from-slate-900 via-violet-800 to-rose-600 bg-clip-text text-2xl font-bold tracking-tight text-transparent">
            {view === 'login' ? 'Admin Login' : 'Reset Password'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {view === 'login'
              ? 'Sign in to access BRA VIP Studio ✨'
              : 'Enter your username and recovery code to set a new password'}
          </p>
        </div>

        {view === 'login' ? (
          <form onSubmit={handleSubmit} className="animate-panel-in space-y-4">
            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-500 uppercase"
              >
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold tracking-wider text-slate-500 uppercase"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={openForgotPassword}
                  className="text-xs font-medium text-slate-600 underline-offset-2 transition hover:text-slate-900 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            {successMessage && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                {successMessage}
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="btn-press btn-shimmer vip-gradient flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(192,38,211,0.65)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>🔐 Login</span>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="animate-panel-in space-y-4">
            {!resetConfigured && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                Password reset needs <code className="font-semibold">PASSWORD_RESET_CODE</code> set
                in <code className="font-semibold">.env.local</code> (or hosting environment
                variables).
              </div>
            )}

            <div>
              <label
                htmlFor="reset-username"
                className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-500 uppercase"
              >
                Username
              </label>
              <input
                id="reset-username"
                name="reset-username"
                type="text"
                autoComplete="username"
                required
                value={resetUsername}
                onChange={(e) => setResetUsername(e.target.value)}
                placeholder="Enter admin username"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="recovery-code"
                className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-500 uppercase"
              >
                Recovery Code
              </label>
              <input
                id="recovery-code"
                name="recovery-code"
                type="password"
                autoComplete="off"
                required
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
                placeholder="Enter PASSWORD_RESET_CODE"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-500 uppercase"
              >
                New Password
              </label>
              <input
                id="new-password"
                name="new-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-500 uppercase"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-password"
                name="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="btn-press btn-shimmer vip-gradient flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(192,38,211,0.65)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>Resetting...</span>
                </>
              ) : (
                <span>🔑 Reset Password</span>
              )}
            </button>

            <button
              type="button"
              onClick={backToLogin}
              className="btn-press w-full rounded-2xl border border-slate-200 bg-white/85 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white"
            >
              Back to Login
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
