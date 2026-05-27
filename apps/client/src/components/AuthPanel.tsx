import { useState } from 'react';
import { Shield } from 'lucide-react';
import type { AuthResponse } from '../types/api';
import type { ApiClient } from '../lib/apiClient';

interface Props {
  api: ApiClient;
  onAuth(auth: AuthResponse): void;
}

export function AuthPanel({ api, onAuth }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const auth = mode === 'login' ? await api.login(username, password) : await api.register(username, password);
      onAuth(auth);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl items-center justify-center px-6 py-12">
      <div className="grid w-full gap-8 rounded-3xl border border-white/10 bg-panel/80 p-8 shadow-glow backdrop-blur lg:grid-cols-[1.1fr_0.9fr]">
        <section className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-accent/30 to-cyan-500/10 p-8">
          <div>
            <div className="mb-8 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm text-white/80">
              <Shield size={18} /> Master-authenticated launcher
            </div>
            <h1 className="text-5xl font-black tracking-tight text-white">Rage Platform Client</h1>
            <p className="mt-5 max-w-xl text-lg text-slate-300">
              Sign in, browse live game instances, verify server assets, and launch GTA 5 through a safe mock handoff pipeline.
            </p>
          </div>
          <div className="mt-16 grid grid-cols-3 gap-3 text-sm text-slate-300">
            <div className="rounded-2xl bg-black/20 p-4"><b className="block text-white">JWT</b> Session tokens</div>
            <div className="rounded-2xl bg-black/20 p-4"><b className="block text-white">Assets</b> Streamed updates</div>
            <div className="rounded-2xl bg-black/20 p-4"><b className="block text-white">Admin</b> Role-gated tools</div>
          </div>
        </section>

        <form onSubmit={submit} className="rounded-2xl border border-white/10 bg-ink/80 p-8">
          <h2 className="text-2xl font-bold text-white">{mode === 'login' ? 'Login' : 'Create account'}</h2>
          <p className="mt-2 text-sm text-slate-400">The first registered user is promoted to Admin for local bootstrap.</p>
          <label className="mt-8 block text-sm text-slate-300">Username</label>
          <input value={username} onChange={(event) => setUsername(event.target.value)} className="mt-2 w-full rounded-xl border-white/10 bg-white/5 text-white" />
          <label className="mt-5 block text-sm text-slate-300">Password</label>
          <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" className="mt-2 w-full rounded-xl border-white/10 bg-white/5 text-white" />
          {error && <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>}
          <button disabled={busy} className="mt-6 w-full rounded-xl bg-accent px-4 py-3 font-bold text-white shadow-glow transition hover:bg-accent/90 disabled:opacity-60">
            {busy ? 'Working...' : mode === 'login' ? 'Login' : 'Register'}
          </button>
          <button type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="mt-4 w-full text-sm text-slate-300 hover:text-white">
            {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Login'}
          </button>
        </form>
      </div>
    </div>
  );
}
