import { contextBridge, ipcRenderer } from 'electron';

// Explicit, typed IPC bridge to renderer
export interface ElectronAPI {
  getAppVersion: () => Promise<string>;
  getApiUrl: () => Promise<string>;
  platform: string;
}

const api: ElectronAPI = {
  getAppVersion: () => ipcRenderer.invoke('app:get-version'),
  getApiUrl: () => ipcRenderer.invoke('app:get-api-url'),
  platform: process.platform
};

// Safe exposure via contextBridge
contextBridge.exposeInMainWorld('electronAPI', api);
