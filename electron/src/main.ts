import { app, BrowserWindow, ipcMain, shell } from 'electron';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '../.env') });

// Simple dev mode detection (replaces electron-is-dev ESM module)
const isDev = !app.isPackaged;

import {
  initializeAgentHost,
  runAgentQuery,
  setCanvasCommandExecutor,
  stopAgent,
  isRunning,
} from './agent-host';

// Keep a global reference of the window object
let mainWindow: BrowserWindow | null = null;

// Port configuration
const PENPOT_PORT = process.env.PENPOT_FRONTEND_PORT || 3000;
const SIDEBAR_PORT = process.env.SIDEBAR_PORT || 3001;

function createWindow(): void {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 600,
    center: true,
    title: 'Claude Color',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true,
    },
    backgroundColor: '#1a1a2e',
    fullscreenable: true,
  });

  // Make visible on all macOS Spaces/workspaces
  if (process.platform === 'darwin') {
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }

  // Load the app
  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Emitted when the window is closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Log when ready and initialize agent
  mainWindow.webContents.on('did-finish-load', async () => {
    console.log('Claude Color window loaded');

    // Initialize agent host with main window
    await initializeAgentHost(mainWindow!);

    // Set up canvas command executor to bridge to Penpot
    setCanvasCommandExecutor(async (command: string, args: unknown[]) => {
      return executeCanvasCommand(command, args);
    });

    console.log('Agent host initialized');
  });
}

// Helper to execute canvas commands (reuses bridge logic)
async function executeCanvasCommand(command: string, args: unknown[]): Promise<unknown> {
  if (!mainWindow) {
    throw new Error('Main window not available');
  }

  const requestId = `cmd-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  return new Promise((resolve, reject) => {
    const responseHandler = (_event: Electron.IpcMainEvent, response: { requestId: string; result?: unknown; error?: string }) => {
      if (response.requestId === requestId) {
        ipcMain.removeListener('bridge:commandResponse', responseHandler);
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response.result);
        }
      }
    };

    ipcMain.on('bridge:commandResponse', responseHandler);

    mainWindow!.webContents.send('bridge:executeInPenpot', {
      requestId,
      command,
      args,
    });

    setTimeout(() => {
      ipcMain.removeListener('bridge:commandResponse', responseHandler);
      reject(new Error(`Command timeout: ${command}`));
    }, 30000);
  });
}

// IPC Handlers for bridge communication
function setupIpcHandlers(): void {
  // Bridge: Get selection from Penpot
  ipcMain.handle('bridge:getSelection', async () => {
    // Will be implemented in Phase 2
    return { shapes: [], count: 0 };
  });

  // Bridge: Modify shape in Penpot
  ipcMain.handle('bridge:modifyShape', async (_event, change) => {
    // Will be implemented in Phase 2
    console.log('bridge:modifyShape', change);
    return { success: true };
  });

  // Bridge: Create shape in Penpot
  ipcMain.handle('bridge:createShape', async (_event, shape) => {
    // Will be implemented in Phase 2
    console.log('bridge:createShape', shape);
    return { success: true, id: 'new-shape-id' };
  });

  // Bridge: Execute command on Penpot via the AI adapter
  ipcMain.handle('bridge:executeCommand', async (_event, command: string, args: unknown[]) => {
    if (!mainWindow) {
      throw new Error('Main window not available');
    }

    // Create a unique ID for this command request
    const requestId = `cmd-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    return new Promise((resolve, reject) => {
      // Set up one-time listener for the response
      const responseHandler = (_event: Electron.IpcMainEvent, response: { requestId: string; result?: unknown; error?: string }) => {
        if (response.requestId === requestId) {
          ipcMain.removeListener('bridge:commandResponse', responseHandler);
          if (response.error) {
            reject(new Error(response.error));
          } else {
            resolve(response.result);
          }
        }
      };

      ipcMain.on('bridge:commandResponse', responseHandler);

      // Send command to renderer to forward to Penpot iframe
      mainWindow!.webContents.send('bridge:executeInPenpot', {
        requestId,
        command,
        args,
      });

      // Timeout after 30 seconds
      setTimeout(() => {
        ipcMain.removeListener('bridge:commandResponse', responseHandler);
        reject(new Error(`Command timeout: ${command}`));
      }, 30000);
    });
  });

  // Agent: Send message to Claude
  ipcMain.handle('agent:sendMessage', async (_event, message: string, options?: { mode?: 'direct' | 'suggest' }) => {
    console.log('[Main] agent:sendMessage received:', message.substring(0, 50), 'options:', options);

    if (!mainWindow) {
      console.log('[Main] No mainWindow');
      throw new Error('Main window not available');
    }

    if (isRunning()) {
      console.log('[Main] Agent already running');
      throw new Error('Agent is already processing a request');
    }

    const mode = options?.mode || 'direct';

    // Get current context from canvas
    let context = { selection: [] as string[], shapes: {}, currentPageId: '', mode };
    try {
      const selection = await executeCanvasCommand('getSelection', []) as string[];
      const pageId = await executeCanvasCommand('getCurrentPageId', []) as string;
      context = { selection, shapes: {}, currentPageId: pageId, mode };
    } catch (error) {
      console.warn('[Main] Could not get canvas context:', error);
    }

    console.log('[Main] Calling runAgentQuery...');
    // Run the agent query (this sends messages via IPC as it streams)
    await runAgentQuery(message, context, mainWindow);
    console.log('[Main] runAgentQuery completed');

    return { success: true };
  });

  // Agent: Get current context
  ipcMain.handle('agent:getContext', async () => {
    try {
      const selection = await executeCanvasCommand('getSelection', []) as string[];
      const pageId = await executeCanvasCommand('getCurrentPageId', []) as string;
      return { selection, currentPageId: pageId };
    } catch (error) {
      console.warn('Could not get context:', error);
      return { selection: [], currentPageId: null };
    }
  });

  // Agent: Stop current query
  ipcMain.handle('agent:stop', async () => {
    stopAgent();
    return { stopped: true };
  });

  // Agent: Check if running
  ipcMain.handle('agent:isRunning', async () => {
    return { running: isRunning() };
  });

  // Window controls
  ipcMain.on('window:minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.on('window:maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });

  ipcMain.on('window:close', () => {
    mainWindow?.close();
  });
}

// Allow self-signed certificates for localhost (local Penpot development)
app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
  const urlObj = new URL(url);
  if (urlObj.hostname === 'localhost' || urlObj.hostname === '127.0.0.1') {
    // Allow self-signed certs for local development
    event.preventDefault();
    callback(true);
  } else {
    // Default behavior for other hosts
    callback(false);
  }
});

// App lifecycle
app.whenReady().then(() => {
  setupIpcHandlers();
  createWindow();

  app.on('activate', () => {
    // On macOS, re-create window when dock icon is clicked
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // On macOS, keep app running until Cmd+Q
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Security: Prevent new window creation
app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(() => {
    return { action: 'deny' };
  });
});

// Handle errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});
