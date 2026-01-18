import { contextBridge, ipcRenderer } from 'electron';

// Type definitions for the exposed API
interface BridgeAPI {
  getSelection: () => Promise<string[]>;
  modifyShape: (change: unknown) => Promise<{ success: boolean }>;
  createShape: (shape: unknown) => Promise<{ success: boolean; id: string }>;
  executeCommand: (command: string, args: unknown[]) => Promise<unknown>;
}

interface SendMessageOptions {
  mode?: 'direct' | 'suggest';
}

interface AgentAPI {
  sendMessage: (message: string, options?: SendMessageOptions) => Promise<{ response: string }>;
  getContext: () => Promise<{ selection: unknown; screen: unknown }>;
  onMessage: (callback: (message: unknown) => void) => () => void;
  onStreamChunk: (callback: (chunk: string) => void) => () => void;
}

interface WindowAPI {
  minimize: () => void;
  maximize: () => void;
  close: () => void;
}

interface InternalAPI {
  onExecuteCommand: (callback: (data: { requestId: string; command: string; args: unknown[] }) => void) => () => void;
  sendCommandResponse: (response: { requestId: string; result?: unknown; error?: string }) => void;
}

interface ClaudeColorAPI {
  bridge: BridgeAPI;
  agent: AgentAPI;
  window: WindowAPI;
  internal: InternalAPI;
  platform: NodeJS.Platform;
}

// Expose protected methods to the renderer process
const claudeColorAPI: ClaudeColorAPI = {
  // Bridge API for Penpot communication
  bridge: {
    getSelection: () => ipcRenderer.invoke('bridge:getSelection'),
    modifyShape: (change) => ipcRenderer.invoke('bridge:modifyShape', change),
    createShape: (shape) => ipcRenderer.invoke('bridge:createShape', shape),
    executeCommand: (command, args) => ipcRenderer.invoke('bridge:executeCommand', command, args),
  },

  // Agent API for Claude communication
  agent: {
    sendMessage: (message, options) => ipcRenderer.invoke('agent:sendMessage', message, options),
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

  // Internal APIs for renderer bridge
  internal: {
    onExecuteCommand: (callback) => {
      const handler = (_event: Electron.IpcRendererEvent, data: { requestId: string; command: string; args: unknown[] }) => callback(data);
      ipcRenderer.on('bridge:executeInPenpot', handler);
      return () => ipcRenderer.removeListener('bridge:executeInPenpot', handler);
    },
    sendCommandResponse: (response) => ipcRenderer.send('bridge:commandResponse', response),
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
