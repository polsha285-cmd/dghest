import { contextBridge, ipcRenderer } from 'electron';

interface LaunchProgress {
  stage: string;
  percent: number;
  message: string;
}

interface ServerInfo {
  id: string;
  server_name: string;
  ip_address: string;
  port: number;
  assets_url: string;
}

contextBridge.exposeInMainWorld('rageClient', {
  getApiBaseUrl: () => ipcRenderer.invoke('settings:get-api-base-url'),
  setApiBaseUrl: (url: string) => ipcRenderer.invoke('settings:set-api-base-url', url),
  connectToServer: (server: ServerInfo, token: string) => ipcRenderer.invoke('game:connect', server, token),
  chooseGamePath: () => ipcRenderer.invoke('game:choose-path'),
  onLaunchProgress: (callback: (progress: LaunchProgress) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: LaunchProgress) => callback(progress);
    ipcRenderer.on('game:launch-progress', listener);
    return () => ipcRenderer.removeListener('game:launch-progress', listener);
  }
});
