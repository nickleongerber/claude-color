import { app, BrowserWindow, ipcMain, shell } from 'electron';
import * as path from 'path';
import isDev from 'electron-is-dev';

// Keep a global reference of the window object
let mainWindow: BrowserWindow | null = null;

// Port configuration
const PENPOT_PORT = process.env.PENPOT_FRONTEND_PORT || 3000;
const SIDEBAR_PORT = process.env.SIDEBAR_PORT || 3001;

function createWindow(): void {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 1200,
    minHeight: 700,
    title: 'Claude Color',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true, // Enable webview for Penpot
    },
    // Modern look
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 15, y: 15 },
    backgroundColor: '#1a1a2e',
  });

  // Load the app
  if (isDev) {
    // In development, load from dev servers
    mainWindow.loadURL(`http://localhost:${PENPOT_PORT}`);

    // Open DevTools in development
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    // In production, load from built files
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Emitted when the window is closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Log when ready
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('Claude Color window loaded');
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

  // Agent: Send message to Claude
  ipcMain.handle('agent:sendMessage', async (_event, message) => {
    // Will be implemented in Phase 3
    console.log('agent:sendMessage', message);
    return { response: 'Agent not yet implemented' };
  });

  // Agent: Get current context
  ipcMain.handle('agent:getContext', async () => {
    // Will be implemented in Phase 3
    return { selection: null, screen: null };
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
