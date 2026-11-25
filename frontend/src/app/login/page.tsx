'use client';

import { FormEvent, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { api, setSession } from '@/lib/api';
import { DEMO_ACCOUNTS, ROLE_HOME, ROLE_LABELS } from '@/lib/roles';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@temerachi.com');
  const [password, setPassword] = useState('Admin123!');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function applyAccount(nextEmail: string) {
    const account = DEMO_ACCOUNTS.find((item) => item.email === nextEmail);
    setEmail(nextEmail);
    if (account) setPassword(account.password);
  }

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

  const selectedDemo = DEMO_ACCOUNTS.find((account) => account.email === email)?.email ?? '';

  return (
    <div className="relative min-h-screen overflow-hidden bg-cream text-roast-900">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#c4a57440,_transparent_55%)]" />
      <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-12">
        <div className="mb-6 text-center">
          <img src="/temerachi-logo.png" alt="Temerachi" className="mx-auto h-32 w-auto sm:h-40" />
          <h1 className="font-display text-4xl leading-none">Temerachi</h1>
          <p className="mt-2 text-sm tracking-wide text-roast-600">Coffee export portal</p>
        </div>

        <form onSubmit={onSubmit} className="card p-6 sm:p-8">
          <h2 className="font-display text-2xl">Sign in</h2>
          <p className="mt-1 text-sm text-roast-600">Use your portal account, or pick a demo role.</p>

          <div className="mt-6 space-y-4">
            <label className="block">
              <span className="label">Demo role</span>
              <select className="input" value={selectedDemo} onChange={(e) => applyAccount(e.target.value)}>
                <option value="" disabled>
                  Choose a role
                </option>
                {DEMO_ACCOUNTS.map((account) => (
                  <option key={account.email} value={account.email}>
                    {ROLE_LABELS[account.role]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="label">Email</span>
              <input
                className="input"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="label">Password</span>
              <span className="relative block">
                <input
                  className="input pr-11"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-roast-600"
                  onClick={() => setShowPassword((open) => !open)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </label>

            {error ? <p className="text-sm text-rose-700">{error}</p> : null}

            <button className="btn-primary w-full" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
