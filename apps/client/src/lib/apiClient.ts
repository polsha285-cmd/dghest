import type { AuthResponse, ServerInfo, User } from '../types/api';

export class ApiClient {
  constructor(private baseUrl: string, private token?: string) {}

  setBaseUrl(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  setToken(token?: string) {
    this.token = token;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set('Content-Type', 'application/json');
    if (this.token) headers.set('Authorization', `Bearer ${this.token}`);

    const response = await fetch(`${this.baseUrl}${path}`, { ...init, headers });
    if (response.status === 204) return undefined as T;

    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(body.error ?? `Request failed with HTTP ${response.status}`);
    }
    return body as T;
  }

  login(username: string, password: string) {
    return this.request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
  }

  register(username: string, password: string) {
    return this.request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify({ username, password }) });
  }

  async getServers() {
    return (await this.request<{ servers: ServerInfo[] }>('/servers')).servers;
  }

  async getAdminUsers(search = '') {
    return (await this.request<{ users: User[] }>(`/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`)).users;
  }

  updateUser(id: string, data: Partial<Pick<User, 'username' | 'role'>>) {
    return this.request<{ user: User }>(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  deleteUser(id: string) {
    return this.request<void>(`/admin/users/${id}`, { method: 'DELETE' });
  }

  async getAdminServers() {
    return (await this.request<{ servers: ServerInfo[] }>('/admin/servers')).servers;
  }

  createServer(data: Omit<ServerInfo, 'id'>) {
    return this.request<{ server: ServerInfo }>('/admin/servers', { method: 'POST', body: JSON.stringify(data) });
  }

  updateServer(id: string, data: Partial<ServerInfo>) {
    return this.request<{ server: ServerInfo }>(`/admin/servers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  deleteServer(id: string) {
    return this.request<void>(`/admin/servers/${id}`, { method: 'DELETE' });
  }
}
