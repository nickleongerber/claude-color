import { contextBridge, ipcRenderer } from 'electron';

// Type definitions for the exposed API
interface BridgeAPI {
  getSelection: () => Promise<{ shapes: unknown[]; count: number }>;
  modifyShape: (change: unknown) => Promise<{ success: boolean }>;
  createShape: (shape: unknown) => Promise<{ success: boolean; id: string }>;
}

interface AgentAPI {
  sendMessage: (message: string) => Promise<{ response: string }>;
  getContext: () => Promise<{ selection: unknown; screen: unknown }>;
  onMessage: (callback: (message: unknown) => void) => () => void;
  onStreamChunk: (callback: (chunk: string) => void) => () => void;
}

interface WindowAPI {
  minimize: () => void;
  maximize: () => void;
  close: () => void;
}

interface ClaudeColorAPI {
  bridge: BridgeAPI;
  agent: AgentAPI;
  window: WindowAPI;
  platform: NodeJS.Platform;
}

// Expose protected methods to the renderer process
const claudeColorAPI: ClaudeColorAPI = {
  // Bridge API for Penpot communication
  bridge: {
    getSelection: () => ipcRenderer.invoke('bridge:getSelection'),
    modifyShape: (change) => ipcRenderer.invoke('bridge:modifyShape', change),
    createShape: (shape) => ipcRenderer.invoke('bridge:createShape', shape),
  },

  // Agent API for Claude communication
  agent: {
    sendMessage: (message) => ipcRenderer.invoke('agent:sendMessage', message),
    getContext: () => ipcRenderer.invoke('agent:getContext'),
    onMessage: (callback) => {
      const handler = (_event: Electron.IpcRendererEvent, message: unknown) => callback(message);
      ipcRenderer.on('agent:message', handler);
      return () => ipcRenderer.removeListener('agent:message', handler);
    },
    onStreamChunk: (callback) => {
      const handler = (_event: Electron.IpcRendererEvent, chunk: string) => callback(chunk);
      ipcRenderer.on('agent:streamChunk', handler);
      return () => ipcRenderer.removeListener('agent:streamChunk', handler);
    },
  },

  // Window controls
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
  },

  // Platform info
  platform: process.platform,
};

// Expose the API to the renderer process
contextBridge.exposeInMainWorld('claudeColor', claudeColorAPI);

// Type augmentation for window object
declare global {
  interface Window {
    claudeColor: ClaudeColorAPI;
  }
}
