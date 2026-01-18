// React hook for bridge functionality

import { useState, useEffect, useCallback } from 'react';
import { bridge, isBridgeAvailable, onConnectionChange } from './client';
import type { Shape, BridgeResult } from './types';

export interface UseBridgeState {
  isAvailable: boolean;
  isLoading: boolean;
  selectedShapes: Shape[];
  error: string | null;
}

export interface UseBridgeActions {
  refreshSelection: () => Promise<void>;
  selectShape: (id: string) => Promise<void>;
  deselectAll: () => Promise<void>;
}

export type UseBridgeReturn = UseBridgeState & UseBridgeActions & {
  bridge: typeof bridge;
};

/**
 * React hook for interacting with Penpot through the bridge
 */
export function useBridge(): UseBridgeReturn {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedShapes, setSelectedShapes] = useState<Shape[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Subscribe to connection changes (for iframe postMessage bridge)
  useEffect(() => {
    // Initial check
    setIsAvailable(isBridgeAvailable());

    // Subscribe to connection changes
    const unsubscribe = onConnectionChange((connected) => {
      setIsAvailable(connected);
    });

    return unsubscribe;
  }, []);

  // Refresh selection from Penpot
  const refreshSelection = useCallback(async () => {
    if (!isAvailable) return;

    setIsLoading(true);
    setError(null);

    const result: BridgeResult<Shape[]> = await bridge.getSelectedShapes();

    if (result.success && result.data) {
      setSelectedShapes(result.data);
    } else {
      setError(result.error || 'Failed to get selection');
    }

    setIsLoading(false);
  }, [isAvailable]);

  // Select a shape
  const selectShape = useCallback(async (id: string) => {
    if (!isAvailable) return;

    setIsLoading(true);
    setError(null);

    const result = await bridge.selectShape(id);

    if (!result.success) {
      setError(result.error || 'Failed to select shape');
    } else {
      await refreshSelection();
    }

    setIsLoading(false);
  }, [isAvailable, refreshSelection]);

  // Deselect all
  const deselectAll = useCallback(async () => {
    if (!isAvailable) return;

    setIsLoading(true);
    setError(null);

    const result = await bridge.deselectAll();

    if (result.success) {
      setSelectedShapes([]);
    } else {
      setError(result.error || 'Failed to deselect');
    }

    setIsLoading(false);
  }, [isAvailable]);

  return {
    isAvailable,
    isLoading,
    selectedShapes,
    error,
    refreshSelection,
    selectShape,
    deselectAll,
    bridge,
  };
}

export default useBridge;
