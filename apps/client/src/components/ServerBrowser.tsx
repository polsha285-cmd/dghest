import { useEffect, useMemo, useState } from 'react';
import { Download, Gamepad2, RefreshCcw, Signal } from 'lucide-react';
import type { ApiClient } from '../lib/apiClient';
import type { LaunchProgress, ServerInfo } from '../types/api';

interface Props {
  api: ApiClient;
  token: string;
}

export function ServerBrowser({ api, token }: Props) {
  const [servers, setServers] = useState<ServerInfo[]>([]);
  const [progress, setProgress] = useState<LaunchProgress | null>(null);
  const [launchMessage, setLaunchMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadServers() {
    setLoading(true);
    try {
      setServers(await api.getServers());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadServers();
    return window.rageClient.onLaunchProgress(setProgress);
  }, []);

  const totalPlayers = useMemo(() => servers.reduce((sum, server) => sum + server.current_players, 0), [servers]);

  async function connect(server: ServerInfo) {
    setLaunchMessage(null);
    const result = await window.rageClient.connectToServer(server, token);
    setLaunchMessage(result.message);
  }

  return (
    <section className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-panel p-5">
          <p className="text-sm text-slate-400">Online servers</p>
          <p className="mt-2 text-3xl font-black text-white">{servers.length}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-panel p-5">
          <p className="text-sm text-slate-400">Active players</p>
          <p className="mt-2 text-3xl font-black text-white">{totalPlayers}</p>
        </div>
        <button onClick={loadServers} className="flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-5 font-bold text-white transition hover:bg-white/10">
          <RefreshCcw className={loading ? 'animate-spin' : ''} size={18} /> Refresh list
        </button>
      </div>

      {progress && (
        <div className="rounded-2xl border border-accent/30 bg-accent/10 p-5">
          <div className="flex items-center justify-between text-sm text-slate-200">
            <span>{progress.message}</span>
            <span>{progress.percent}%</span>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-black/40">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress.percent}%` }} />
          </div>
          {launchMessage && <p className="mt-3 text-sm text-slate-300">{launchMessage}</p>}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {servers.map((server) => (
          <article key={server.id} className="rounded-2xl border border-white/10 bg-panel/90 p-5 transition hover:border-accent/40 hover:shadow-glow">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-white">{server.server_name}</h3>
                <p className="mt-1 text-sm text-slate-400">{server.ip_address}:{server.port}</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-sm text-emerald-300">
                <Signal size={14} /> {server.status}
              </span>
            </div>
            <p className="mt-4 min-h-12 text-sm text-slate-300">{server.description || 'No description supplied.'}</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-3 text-sm text-slate-300">
                <span className="rounded-xl bg-white/5 px-3 py-2">{server.current_players}/{server.max_players} players</span>
                <span className="rounded-xl bg-white/5 px-3 py-2">Ping: live</span>
                <span className="inline-flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2"><Download size={14} /> Assets</span>
              </div>
              <button onClick={() => connect(server)} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 font-bold text-white hover:bg-accent/90">
                <Gamepad2 size={18} /> Connect
              </button>
            </div>
          </article>
        ))}
      </div>

      {!servers.length && !loading && <div className="rounded-2xl border border-white/10 bg-panel p-8 text-center text-slate-400">No online servers yet. Start the dedicated emulator to publish one.</div>}
    </section>
  );
}
