'use client';

import { FormEvent, useState } from 'react';
import { api, setSession } from '@/lib/api';
import { DEMO_ACCOUNTS, ROLE_HOME, ROLE_LABELS } from '@/lib/roles';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@temerachi.com');
  const [password, setPassword] = useState('Admin123!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api<{ accessToken: string; user: unknown }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSession(res.accessToken, res.user);
      window.location.href = ROLE_HOME;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-roast-900 text-cream">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_#c4a57433,_transparent_45%),radial-gradient(circle_at_bottom_left,_#3f6b4a44,_transparent_40%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-6xl items-center gap-10 px-6 py-10">
        <div className="hidden flex-1 pr-4 lg:block">
          <p className="text-sm uppercase tracking-[0.3em] text-gold-400">Temerachi Coffee</p>
          <h1 className="mt-4 font-display text-5xl leading-tight">Export management from farm to FOB</h1>
          <p className="mt-6 max-w-lg text-cream/75">
            Sign in with a role from the Temerachi document. Admin can also create new accounts and set passwords.
          </p>
        </div>
        <div className="w-full max-w-md">
          <form onSubmit={onSubmit} className="card p-8 text-roast-900">
            <h2 className="font-display text-2xl">Sign in</h2>
            <p className="mt-1 text-sm text-roast-600">Pick a demo role or enter credentials.</p>
            <div className="mt-6 space-y-4">
              <label className="block">
                <span className="label">Email</span>
                <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="block">
                <span className="label">Password</span>
                <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              {error ? <p className="text-sm text-rose-700">{error}</p> : null}
              <button className="btn-primary w-full" disabled={loading}>
                {loading ? 'Signing in…' : 'Enter portal'}
              </button>
            </div>
          </form>
          <div className="card mt-4 max-h-80 overflow-y-auto p-4 text-roast-900">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-roast-600">Role accounts</p>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  className="w-full rounded-xl border border-roast-700/10 px-3 py-2 text-left hover:bg-cream"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword(account.password);
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold">{ROLE_LABELS[account.role]}</span>
                    <span className="text-xs text-roast-600">{account.password}</span>
                  </div>
                  <p className="text-xs text-roast-600">{account.title}</p>
                  <p className="text-xs text-roast-600">{account.email}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
