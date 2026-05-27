export type Role = 'User' | 'Admin';
export type ServerStatus = 'Online' | 'Offline';

export interface User {
  id: string;
  username: string;
  role: Role;
  created_at: string;
}

export interface ServerInfo {
  id: string;
  server_name: string;
  ip_address: string;
  port: number;
  status: ServerStatus;
  current_players: number;
  max_players: number;
  description: string;
  assets_url: string;
  last_heartbeat?: string | null;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface LaunchProgress {
  stage: 'checking-assets' | 'downloading-assets' | 'detecting-game' | 'launching-game' | 'complete' | 'error';
  percent: number;
  message: string;
}

export interface LaunchResult {
  ok: boolean;
  connectionFile?: string;
  gamePath?: string;
  processId?: number;
  message: string;
}
