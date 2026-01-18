// Bridge Client - TypeScript interface to Penpot via Electron IPC

import type {
  Shape,
  ShapeUpdate,
  CreateRectOptions,
  CreateEllipseOptions,
  CreateFrameOptions,
  CreateTextOptions,
  FillOptions,
  StrokeOptions,
  ShadowOptions,
  BridgeResult,
  BatchCommand,
  BatchResult,
} from './types';

// Track connection state
let isConnected = false;
let connectionListeners: ((connected: boolean) => void)[] = [];

/**
 * Check if we're running in an iframe (sidebar loaded in Electron renderer)
 */
function isInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Check if we're running in Electron with the bridge available
 */
export function isBridgeAvailable(): boolean {
  // Direct Electron bridge
  if (typeof window !== 'undefined' && !!window.claudeColor?.bridge) {
    return true;
  }
  // In iframe - use postMessage bridge
  if (isInIframe()) {
    return isConnected;
  }
  return false;
}

/**
 * Subscribe to connection state changes
 */
export function onConnectionChange(callback: (connected: boolean) => void): () => void {
  connectionListeners.push(callback);
  // Immediately call with current state
  callback(isConnected);
  return () => {
    connectionListeners = connectionListeners.filter(cb => cb !== callback);
  };
}

// Pending postMessage requests
const pendingRequests = new Map<string, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();
let requestCounter = 0;

/**
 * Execute a command via postMessage (for iframe context)
 */
async function executeViaPostMessage<T>(command: string, args: unknown[]): Promise<T> {
  return new Promise((resolve, reject) => {
    const requestId = `sidebar-${++requestCounter}-${Date.now()}`;

    pendingRequests.set(requestId, {
      resolve: resolve as (value: unknown) => void,
      reject
    });

    window.parent.postMessage({
      type: 'sidebar-bridge-command',
      requestId,
      command,
      args
    }, '*');

    // Timeout after 30 seconds
    setTimeout(() => {
      if (pendingRequests.has(requestId)) {
        pendingRequests.delete(requestId);
        reject(new Error('Command timeout'));
      }
    }, 30000);
  });
}

// Listen for postMessage responses from parent
if (typeof window !== 'undefined') {
  window.addEventListener('message', (event) => {
    const { type, requestId, result, error, connected, penpotConnected } = event.data || {};

    // Handle bridge command responses
    if (type === 'sidebar-bridge-response' && requestId) {
      const pending = pendingRequests.get(requestId);
      if (pending) {
        pendingRequests.delete(requestId);
        if (error) {
          pending.reject(new Error(error));
        } else {
          pending.resolve(result);
        }
      }
    }

    // Handle connection status updates
    if (type === 'sidebar-connection-status') {
      const wasConnected = isConnected;
      isConnected = connected && penpotConnected;
      if (wasConnected !== isConnected) {
        connectionListeners.forEach(cb => cb(isConnected));
      }
    }
  });

  // Request initial connection status if in iframe
  if (isInIframe()) {
    setTimeout(() => {
      window.parent.postMessage({ type: 'sidebar-check-connection' }, '*');
    }, 100);
  }
}

/**
 * Execute a command on Penpot via the bridge
 */
async function executeCommand<T>(command: string, ...args: unknown[]): Promise<BridgeResult<T>> {
  // Try direct Electron bridge first
  if (typeof window !== 'undefined' && window.claudeColor?.bridge) {
    try {
      const result = await window.claudeColor.bridge.executeCommand(command, args);
      return {
        success: true,
        data: result as T,
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  // Try postMessage bridge (for iframe context)
  if (isInIframe()) {
    try {
      const result = await executeViaPostMessage<T>(command, args);
      return {
        success: true,
        data: result,
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  return {
    success: false,
    error: 'Bridge not available - not running in Electron',
  };
}

// ============================================================================
// State Reading Functions
// ============================================================================

/**
 * Get the current page ID
 */
export async function getCurrentPageId(): Promise<BridgeResult<string>> {
  return executeCommand<string>('getCurrentPageId');
}

/**
 * Get currently selected shape IDs
 */
export async function getSelection(): Promise<BridgeResult<string[]>> {
  return executeCommand<string[]>('getSelection');
}

/**
 * Get full data for all selected shapes
 */
export async function getSelectedShapes(): Promise<BridgeResult<Shape[]>> {
  return executeCommand<Shape[]>('getSelectedShapes');
}

/**
 * Get a single shape by ID
 */
export async function getShape(id: string): Promise<BridgeResult<Shape | null>> {
  return executeCommand<Shape | null>('getShape', id);
}

/**
 * Get all shapes on the current page as a map
 */
export async function getShapeTree(): Promise<BridgeResult<Record<string, Shape>>> {
  return executeCommand<Record<string, Shape>>('getShapeTree');
}

/**
 * Get all frame shapes on the current page
 */
export async function getFrames(): Promise<BridgeResult<Shape[]>> {
  return executeCommand<Shape[]>('getFrames');
}

// ============================================================================
// Selection Functions
// ============================================================================

/**
 * Select shapes by ID array
 */
export async function selectShapes(ids: string[]): Promise<BridgeResult<void>> {
  return executeCommand<void>('selectShapes', ids);
}

/**
 * Select a single shape by ID
 */
export async function selectShape(id: string): Promise<BridgeResult<void>> {
  return executeCommand<void>('selectShape', id);
}

/**
 * Deselect all shapes
 */
export async function deselectAll(): Promise<BridgeResult<void>> {
  return executeCommand<void>('deselectAll');
}

/**
 * Add a shape to current selection
 */
export async function addToSelection(id: string): Promise<BridgeResult<void>> {
  return executeCommand<void>('addToSelection', id);
}

// ============================================================================
// Shape Creation Functions
// ============================================================================

/**
 * Create a rectangle shape
 */
export async function createRect(options: CreateRectOptions): Promise<BridgeResult<string>> {
  return executeCommand<string>('createRect', options.x, options.y, options.width, options.height);
}

/**
 * Create an ellipse shape
 */
export async function createEllipse(options: CreateEllipseOptions): Promise<BridgeResult<string>> {
  return executeCommand<string>('createEllipse', options.x, options.y, options.width, options.height);
}

/**
 * Create a frame/artboard
 */
export async function createFrame(options: CreateFrameOptions): Promise<BridgeResult<string>> {
  return executeCommand<string>('createFrame', options.x, options.y, options.width, options.height, options.name);
}

/**
 * Create a text shape
 */
export async function createText(options: CreateTextOptions): Promise<BridgeResult<string>> {
  return executeCommand<string>('createText', options.x, options.y, options.width, options.height, options.text);
}

// ============================================================================
// Shape Modification Functions
// ============================================================================

/**
 * Update a shape's properties
 */
export async function updateShape(id: string, updates: ShapeUpdate): Promise<BridgeResult<void>> {
  return executeCommand<void>('updateShape', id, updates);
}

/**
 * Move a shape to new position
 */
export async function moveShape(id: string, x: number, y: number): Promise<BridgeResult<void>> {
  return executeCommand<void>('moveShape', id, x, y);
}

/**
 * Resize a shape
 */
export async function resizeShape(id: string, width: number, height: number): Promise<BridgeResult<void>> {
  return executeCommand<void>('resizeShape', id, width, height);
}

/**
 * Set fill color of a shape
 */
export async function setFill(id: string, options: FillOptions): Promise<BridgeResult<void>> {
  return executeCommand<void>('setFill', id, options.color, options.opacity ?? 1);
}

/**
 * Set stroke of a shape
 */
export async function setStroke(id: string, options: StrokeOptions): Promise<BridgeResult<void>> {
  return executeCommand<void>('setStroke', id, options.color, options.width ?? 1, options.opacity ?? 1);
}

/**
 * Add drop shadow to a shape
 */
export async function setShadow(id: string, options: ShadowOptions): Promise<BridgeResult<void>> {
  return executeCommand<void>(
    'setShadow',
    id,
    options.offsetX ?? 0,
    options.offsetY ?? 4,
    options.blur ?? 8,
    options.spread ?? 0,
    options.color ?? '#000000',
    options.opacity ?? 0.25
  );
}

/**
 * Set opacity of a shape
 */
export async function setOpacity(id: string, opacity: number): Promise<BridgeResult<void>> {
  return executeCommand<void>('setOpacity', id, opacity);
}

/**
 * Set rotation of a shape in degrees
 */
export async function setRotation(id: string, degrees: number): Promise<BridgeResult<void>> {
  return executeCommand<void>('setRotation', id, degrees);
}

/**
 * Set corner radius of a shape
 */
export async function setCornerRadius(id: string, radius: number): Promise<BridgeResult<void>> {
  return executeCommand<void>('setCornerRadius', id, radius);
}

// ============================================================================
// Shape Deletion Functions
// ============================================================================

/**
 * Delete a shape by ID
 */
export async function deleteShape(id: string): Promise<BridgeResult<void>> {
  return executeCommand<void>('deleteShape', id);
}

/**
 * Delete multiple shapes by ID array
 */
export async function deleteShapes(ids: string[]): Promise<BridgeResult<void>> {
  return executeCommand<void>('deleteShapes', ids);
}

/**
 * Delete all selected shapes
 */
export async function deleteSelected(): Promise<BridgeResult<void>> {
  return executeCommand<void>('deleteSelected');
}

// ============================================================================
// Visibility & Lock Functions
// ============================================================================

/**
 * Set visibility of a shape
 */
export async function setHidden(id: string, hidden: boolean): Promise<BridgeResult<void>> {
  return executeCommand<void>('setHidden', id, hidden);
}

/**
 * Set locked state of a shape
 */
export async function setLocked(id: string, locked: boolean): Promise<BridgeResult<void>> {
  return executeCommand<void>('setLocked', id, locked);
}

// ============================================================================
// Composite Actions - Group operations as single undo
// ============================================================================

/**
 * Start a transaction for grouping multiple operations as single undo
 */
export async function startTransaction(name: string): Promise<BridgeResult<string>> {
  return executeCommand<string>('startTransaction', name);
}

/**
 * Commit a transaction, grouping all operations since start as single undo
 */
export async function commitTransaction(transactionId: string): Promise<BridgeResult<boolean>> {
  return executeCommand<boolean>('commitTransaction', transactionId);
}

/**
 * Abort a transaction without committing
 */
export async function abortTransaction(transactionId: string): Promise<BridgeResult<boolean>> {
  return executeCommand<boolean>('abortTransaction', transactionId);
}

/**
 * Execute multiple commands as a single undo operation
 */
export async function executeBatch(name: string, commands: BatchCommand[]): Promise<BridgeResult<BatchResult>> {
  return executeCommand<BatchResult>('executeBatch', name, commands);
}

/**
 * Helper: Execute a function within a transaction
 * All operations performed by the function will be grouped as single undo
 */
export async function withTransaction<T>(
  name: string,
  fn: () => Promise<T>
): Promise<BridgeResult<T>> {
  const txResult = await startTransaction(name);
  if (!txResult.success || !txResult.data) {
    return { success: false, error: txResult.error || 'Failed to start transaction' };
  }

  const transactionId = txResult.data;

  try {
    const result = await fn();
    await commitTransaction(transactionId);
    return { success: true, data: result };
  } catch (err) {
    await abortTransaction(transactionId);
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

// ============================================================================
// Convenience Exports
// ============================================================================

export const bridge = {
  // State
  getCurrentPageId,
  getSelection,
  getSelectedShapes,
  getShape,
  getShapeTree,
  getFrames,

  // Selection
  selectShapes,
  selectShape,
  deselectAll,
  addToSelection,

  // Creation
  createRect,
  createEllipse,
  createFrame,
  createText,

  // Modification
  updateShape,
  moveShape,
  resizeShape,
  setFill,
  setStroke,
  setShadow,
  setOpacity,
  setRotation,
  setCornerRadius,

  // Deletion
  deleteShape,
  deleteShapes,
  deleteSelected,

  // Visibility
  setHidden,
  setLocked,

  // Composite Actions
  startTransaction,
  commitTransaction,
  abortTransaction,
  executeBatch,
  withTransaction,

  // Utils
  isBridgeAvailable,
  onConnectionChange,
};

export default bridge;
