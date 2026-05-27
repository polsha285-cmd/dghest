import { useEffect, useState } from 'react';
import { Database, Trash2 } from 'lucide-react';
import type { ApiClient } from '../lib/apiClient';
import type { ServerInfo, User } from '../types/api';

interface Props {
  api: ApiClient;
}

const emptyServer: Omit<ServerInfo, 'id'> = {
  server_name: 'Los Santos RP',
  ip_address: '127.0.0.1',
  port: 22005,
  status: 'Offline',
  current_players: 0,
  max_players: 128,
  description: 'Admin-created game server entry',
  assets_url: 'https://speed.hetzner.de/1MB.bin'
};

export function AdminPanel({ api }: Props) {
  const [users, setUsers] = useState<User[]>([]);
  const [servers, setServers] = useState<ServerInfo[]>([]);
  const [search, setSearch] = useState('');
  const [serverDraft, setServerDraft] = useState(emptyServer);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const [nextUsers, nextServers] = await Promise.all([api.getAdminUsers(search), api.getAdminServers()]);
    setUsers(nextUsers);
    setServers(nextServers);
  }

  useEffect(() => {
    void load();
  }, []);

  async function saveUser(user: User) {
    await api.updateUser(user.id, { username: user.username, role: user.role });
    setMessage('User synced');
    await load();
  }

  async function saveServer(server: ServerInfo) {
    await api.updateServer(server.id, server);
    setMessage('Server synced');
    await load();
  }

  async function createServer() {
    await api.createServer(serverDraft);
    setMessage('Server created');
    setServerDraft(emptyServer);
    await load();
  }

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-5 text-amber-100">
        <div className="flex items-center gap-3 font-bold"><Database size={18} /> Admin database manager</div>
        <p className="mt-2 text-sm text-amber-100/80">Every edit below performs a live REST request against protected master-server routes.</p>
        {message && <p className="mt-3 text-sm">{message}</p>}
      </div>

      <div className="rounded-2xl border border-white/10 bg-panel p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-black text-white">Users</h2>
          <form onSubmit={(event) => { event.preventDefault(); void load(); }} className="flex gap-2">
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search username" className="rounded-xl border-white/10 bg-white/5 text-white" />
            <button className="rounded-xl bg-white/10 px-4 font-bold text-white">Search</button>
          </form>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-slate-400"><tr><th className="py-3">Username</th><th>Role</th><th>Created</th><th className="text-right">Actions</th></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-white/10">
                  <td className="py-3"><input value={user.username} onChange={(event) => setUsers(users.map((item) => item.id === user.id ? { ...item, username: event.target.value } : item))} className="rounded-lg border-white/10 bg-white/5 text-white" /></td>
                  <td><select value={user.role} onChange={(event) => setUsers(users.map((item) => item.id === user.id ? { ...item, role: event.target.value as User['role'] } : item))} className="rounded-lg border-white/10 bg-white/5 text-white"><option>User</option><option>Admin</option></select></td>
                  <td className="text-slate-400">{new Date(user.created_at).toLocaleString()}</td>
                  <td className="space-x-2 text-right"><button onClick={() => saveUser(user)} className="rounded-lg bg-accent px-3 py-2 font-bold text-white">Save</button><button onClick={async () => { await api.deleteUser(user.id); await load(); }} className="rounded-lg bg-red-500/20 px-3 py-2 text-red-200"><Trash2 size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-panel p-5">
        <h2 className="text-xl font-black text-white">Servers</h2>
        <div className="mt-4 grid gap-3 lg:grid-cols-4">
          <input value={serverDraft.server_name} onChange={(event) => setServerDraft({ ...serverDraft, server_name: event.target.value })} className="rounded-xl border-white/10 bg-white/5 text-white" placeholder="Name" />
          <input value={serverDraft.ip_address} onChange={(event) => setServerDraft({ ...serverDraft, ip_address: event.target.value })} className="rounded-xl border-white/10 bg-white/5 text-white" placeholder="IP" />
          <input value={serverDraft.port} onChange={(event) => setServerDraft({ ...serverDraft, port: Number(event.target.value) })} className="rounded-xl border-white/10 bg-white/5 text-white" placeholder="Port" />
          <button onClick={createServer} className="rounded-xl bg-accent px-4 font-bold text-white">Add server</button>
          <input value={serverDraft.assets_url} onChange={(event) => setServerDraft({ ...serverDraft, assets_url: event.target.value })} className="rounded-xl border-white/10 bg-white/5 text-white lg:col-span-4" placeholder="Assets URL" />
        </div>
        <div className="mt-5 space-y-3">
          {servers.map((server) => (
            <div key={server.id} className="grid gap-3 rounded-xl border border-white/10 bg-black/20 p-4 lg:grid-cols-6">
              <input value={server.server_name} onChange={(event) => setServers(servers.map((item) => item.id === server.id ? { ...item, server_name: event.target.value } : item))} className="rounded-lg border-white/10 bg-white/5 text-white" />
              <input value={server.ip_address} onChange={(event) => setServers(servers.map((item) => item.id === server.id ? { ...item, ip_address: event.target.value } : item))} className="rounded-lg border-white/10 bg-white/5 text-white" />
              <input value={server.port} onChange={(event) => setServers(servers.map((item) => item.id === server.id ? { ...item, port: Number(event.target.value) } : item))} className="rounded-lg border-white/10 bg-white/5 text-white" />
              <input value={server.max_players} onChange={(event) => setServers(servers.map((item) => item.id === server.id ? { ...item, max_players: Number(event.target.value) } : item))} className="rounded-lg border-white/10 bg-white/5 text-white" />
              <select value={server.status} onChange={(event) => setServers(servers.map((item) => item.id === server.id ? { ...item, status: event.target.value as ServerInfo['status'] } : item))} className="rounded-lg border-white/10 bg-white/5 text-white"><option>Online</option><option>Offline</option></select>
              <div className="flex gap-2"><button onClick={() => saveServer(server)} className="flex-1 rounded-lg bg-accent px-3 py-2 font-bold text-white">Save</button><button onClick={async () => { await api.deleteServer(server.id); await load(); }} className="rounded-lg bg-red-500/20 px-3 py-2 text-red-200"><Trash2 size={16} /></button></div>
              <input value={server.assets_url} onChange={(event) => setServers(servers.map((item) => item.id === server.id ? { ...item, assets_url: event.target.value } : item))} className="rounded-lg border-white/10 bg-white/5 text-white lg:col-span-6" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
