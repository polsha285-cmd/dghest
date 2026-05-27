import { useEffect, useMemo, useState } from 'react';
import { LogOut, MonitorCog, Server } from 'lucide-react';
import { ApiClient } from './lib/apiClient';
import { AdminPanel } from './components/AdminPanel';
import { AuthPanel } from './components/AuthPanel';
import { ServerBrowser } from './components/ServerBrowser';
import type { AuthResponse } from './types/api';

export function App() {
  const [apiBaseUrl, setApiBaseUrl] = useState('http://localhost:4000');
  const [auth, setAuth] = useState<AuthResponse | null>(() => {
    const raw = localStorage.getItem('rage-auth');
    return raw ? JSON.parse(raw) as AuthResponse : null;
  });
  const [tab, setTab] = useState<'servers' | 'admin'>('servers');
  const api = useMemo(() => new ApiClient(apiBaseUrl, auth?.token), [apiBaseUrl, auth?.token]);

  useEffect(() => {
    void window.rageClient.getApiBaseUrl().then(setApiBaseUrl);
  }, []);

  function handleAuth(nextAuth: AuthResponse) {
    setAuth(nextAuth);
    localStorage.setItem('rage-auth', JSON.stringify(nextAuth));
  }

  async function updateBaseUrl(url: string) {
    setApiBaseUrl(url);
    await window.rageClient.setApiBaseUrl(url);
  }

  if (!auth) return <AuthPanel api={api} onAuth={handleAuth} />;

  return (
    <div className="min-h-screen text-slate-100">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-accent">Launcher</p>
            <h1 className="text-2xl font-black text-white">Rage Platform</h1>
          </div>
          <nav className="flex flex-wrap items-center gap-2">
            <button onClick={() => setTab('servers')} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-bold ${tab === 'servers' ? 'bg-accent text-white' : 'bg-white/5 text-slate-300'}`}><Server size={17} /> Servers</button>
            {auth.user.role === 'Admin' && <button onClick={() => setTab('admin')} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-bold ${tab === 'admin' ? 'bg-accent text-white' : 'bg-white/5 text-slate-300'}`}><MonitorCog size={17} /> Admin</button>}
            <button onClick={async () => window.rageClient.chooseGamePath()} className="rounded-xl bg-white/5 px-4 py-2 text-sm text-slate-300 hover:text-white">Set GTA path</button>
            <button onClick={() => { localStorage.removeItem('rage-auth'); setAuth(null); }} className="inline-flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2 text-sm text-slate-300 hover:text-white"><LogOut size={16} /> {auth.user.username}</button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-panel/70 p-4">
          <div>
            <p className="font-bold text-white">Master Server</p>
            <p className="text-sm text-slate-400">REST API backing auth, server discovery, and admin sync</p>
          </div>
          <input value={apiBaseUrl} onChange={(event) => updateBaseUrl(event.target.value)} className="w-full rounded-xl border-white/10 bg-white/5 text-white md:w-96" />
        </div>
        {tab === 'servers' ? <ServerBrowser api={api} token={auth.token} /> : <AdminPanel api={api} />}
      </main>
    </div>
  );
}
