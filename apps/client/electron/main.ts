import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import https from 'node:https';
import type { IncomingMessage } from 'node:http';

interface ServerInfo {
  id: string;
  server_name: string;
  ip_address: string;
  port: number;
  assets_url: string;
}

interface LaunchProgress {
  stage: 'checking-assets' | 'downloading-assets' | 'detecting-game' | 'launching-game' | 'complete' | 'error';
  percent: number;
  message: string;
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const settingsPath = () => join(app.getPath('userData'), 'settings.json');

function readSettings(): Record<string, string> {
  try {
    return JSON.parse(readFileSync(settingsPath(), 'utf8')) as Record<string, string>;
  } catch {
    return {};
  }
}

function writeSettings(settings: Record<string, string>) {
  mkdirSync(dirname(settingsPath()), { recursive: true });
  writeFileSync(settingsPath(), JSON.stringify(settings, null, 2));
}

function sendProgress(window: BrowserWindow, progress: LaunchProgress) {
  window.webContents.send('game:launch-progress', progress);
}

function requestHead(url: string): Promise<{ etag?: string; length?: number }> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https:') ? https : http;
    const req = client.request(url, { method: 'HEAD' }, (res) => {
      resolve({
        etag: typeof res.headers.etag === 'string' ? res.headers.etag : undefined,
        length: typeof res.headers['content-length'] === 'string' ? Number(res.headers['content-length']) : undefined
      });
    });
    req.on('error', reject);
    req.end();
  });
}

function download(url: string, target: string, onProgress: (percent: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https:') ? https : http;
    client.get(url, (response: IncomingMessage) => {
      if (!response.statusCode || response.statusCode >= 400) {
        reject(new Error(`Asset download failed with HTTP ${response.statusCode}`));
        return;
      }

      mkdirSync(dirname(target), { recursive: true });
      const total = Number(response.headers['content-length'] ?? 0);
      let downloaded = 0;
      const file = createWriteStream(target);

      response.on('data', (chunk: Buffer) => {
        downloaded += chunk.length;
        if (total > 0) onProgress(Math.round((downloaded / total) * 100));
      });
      response.pipe(file);
      file.on('finish', () => file.close(() => resolve()));
      file.on('error', reject);
    }).on('error', reject);
  });
}

async function verifyAssets(window: BrowserWindow, server: ServerInfo) {
  sendProgress(window, { stage: 'checking-assets', percent: 5, message: `Checking assets for ${server.server_name}` });
  const assetRoot = join(app.getPath('userData'), 'server_assets', server.id);
  const packagePath = join(assetRoot, 'server-assets.bin');
  const manifestPath = join(assetRoot, 'manifest.json');
  await mkdir(assetRoot, { recursive: true });

  const remote: { etag?: string; length?: number } = await requestHead(server.assets_url).catch(() => ({}));
  let local: { etag?: string; length?: number } = {};
  try {
    local = JSON.parse(await readFile(manifestPath, 'utf8')) as { etag?: string; length?: number };
  } catch {
    local = {};
  }

  const hasPackage = existsSync(packagePath);
  const sizeMatches = remote.length ? hasPackage && statSync(packagePath).size === remote.length : hasPackage;
  const etagMatches = remote.etag ? local.etag === remote.etag : true;
  if (sizeMatches && etagMatches) {
    return assetRoot;
  }

  sendProgress(window, { stage: 'downloading-assets', percent: 0, message: 'Downloading server assets' });
  await download(server.assets_url, packagePath, (percent) => {
    sendProgress(window, { stage: 'downloading-assets', percent, message: `Downloading server assets (${percent}%)` });
  });
  await writeFile(manifestPath, JSON.stringify({ ...remote, downloaded_at: new Date().toISOString() }, null, 2));
  return assetRoot;
}

async function canAccess(path: string) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function detectGamePath() {
  const settings = readSettings();
  if (settings.gamePath && (await canAccess(settings.gamePath))) return settings.gamePath;

  const candidates = process.platform === 'win32'
    ? [
        'C:\\Program Files\\Rockstar Games\\Grand Theft Auto V\\GTA5.exe',
        'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Grand Theft Auto V\\GTA5.exe',
        'C:\\Program Files\\Epic Games\\GTAV\\GTA5.exe'
      ]
    : [join(process.cwd(), 'GTA5.exe')];

  for (const candidate of candidates) {
    if (await canAccess(candidate)) return candidate;
  }

  return null;
}

async function chooseGamePath() {
  const result = await dialog.showOpenDialog({
    title: 'Select GTA5.exe',
    properties: ['openFile'],
    filters: [{ name: 'GTA 5 executable', extensions: process.platform === 'win32' ? ['exe'] : ['*'] }]
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const settings = readSettings();
  settings.gamePath = result.filePaths[0];
  writeSettings(settings);
  return result.filePaths[0];
}

async function connectToServer(window: BrowserWindow, server: ServerInfo, token: string) {
  try {
    const assetRoot = await verifyAssets(window, server);
    sendProgress(window, { stage: 'detecting-game', percent: 80, message: 'Detecting GTA 5 installation' });
    const gamePath = await detectGamePath();
    if (!gamePath) {
      throw new Error('GTA5.exe was not found. Select it manually from settings and try again.');
    }

    const connectionFile = join(app.getPath('userData'), 'connection.json');
    await writeFile(connectionFile, JSON.stringify({
      serverId: server.id,
      ip: server.ip_address,
      port: server.port,
      token,
      assetRoot,
      createdAt: new Date().toISOString(),
      hook: 'Mock handoff: a production build would pass this file to a signed C++ DLL injector or native game hook.'
    }, null, 2));

    sendProgress(window, { stage: 'launching-game', percent: 92, message: 'Launching GTA5.exe with connection handoff' });
    const child = spawn(gamePath, [
      `--rage-server=${server.ip_address}:${server.port}`,
      `--rage-auth-token=${token}`,
      `--rage-connection-file=${connectionFile}`
    ], { detached: true, stdio: 'ignore' });
    child.unref();

    sendProgress(window, { stage: 'complete', percent: 100, message: 'Game launch command dispatched' });
    return { ok: true, connectionFile, gamePath, processId: child.pid, message: 'Game launch command dispatched. Native hook is intentionally stubbed.' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown launch error';
    sendProgress(window, { stage: 'error', percent: 100, message });
    return { ok: false, message };
  }
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#070912',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    void window.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    void window.loadFile(join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  ipcMain.handle('settings:get-api-base-url', () => readSettings().apiBaseUrl ?? 'http://localhost:4000');
  ipcMain.handle('settings:set-api-base-url', (_event, url: string) => {
    const settings = readSettings();
    settings.apiBaseUrl = url;
    writeSettings(settings);
  });
  ipcMain.handle('game:choose-path', chooseGamePath);
  ipcMain.handle('game:connect', (event, server: ServerInfo, token: string) => connectToServer(BrowserWindow.fromWebContents(event.sender)!, server, token));

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
