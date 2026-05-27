import type { LaunchProgress, LaunchResult, ServerInfo } from './api';

declare global {
  interface Window {
    rageClient: {
      getApiBaseUrl(): Promise<string>;
      setApiBaseUrl(url: string): Promise<void>;
      connectToServer(server: ServerInfo, token: string): Promise<LaunchResult>;
      chooseGamePath(): Promise<string | null>;
      onLaunchProgress(callback: (progress: LaunchProgress) => void): () => void;
    };
  }
}

export {};
