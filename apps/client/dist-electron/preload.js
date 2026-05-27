import { contextBridge, ipcRenderer } from 'electron';
contextBridge.exposeInMainWorld('rageClient', {
    getApiBaseUrl: () => ipcRenderer.invoke('settings:get-api-base-url'),
    setApiBaseUrl: (url) => ipcRenderer.invoke('settings:set-api-base-url', url),
    connectToServer: (server, token) => ipcRenderer.invoke('game:connect', server, token),
    chooseGamePath: () => ipcRenderer.invoke('game:choose-path'),
    onLaunchProgress: (callback) => {
        const listener = (_event, progress) => callback(progress);
        ipcRenderer.on('game:launch-progress', listener);
        return () => ipcRenderer.removeListener('game:launch-progress', listener);
    }
});
