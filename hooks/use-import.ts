import { useState, useEffect, useCallback } from 'react';
import type { ImportState, ImportItem, AutomationMode } from '@/lib/types';
import { INITIAL_IMPORT_STATE } from '@/lib/types';
import { messages } from '@/lib/messaging';
import { onStorageChange } from '@/services/storage';
import { STORAGE_KEYS } from '@/lib/config';
import { uid } from '@/lib/utils';

/**
 * Hook for managing import workflow state.
 * Reads state reactively from chrome.storage (service worker writes it).
 */
export function useImport() {
  const [state, setState] = useState<ImportState>(INITIAL_IMPORT_STATE);

  // Subscribe to import state changes from the background
  useEffect(() => {
    // Load initial state
    messages.getImportState().then(setState).catch(() => {});

    const unsubscribe = onStorageChange(
      STORAGE_KEYS.IMPORT_STATE as keyof typeof STORAGE_KEYS as never,
      (newValue) => {
        if (newValue) setState(newValue as ImportState);
      },
    );

    return unsubscribe;
  }, []);

  const startImport = useCallback(
    async (urls: string[], mode: AutomationMode = 'dom-automation') => {
      const items: ImportItem[] = urls.map((url) => ({
        id: uid(),
        url,
        status: 'pending',
        retries: 0,
      }));

      await messages.startImport({ items, preferredMode: mode });
    },
    [],
  );

  const cancelImport = useCallback(async () => {
    await messages.cancelImport();
  }, []);

  const resetImport = useCallback(() => {
    setState(INITIAL_IMPORT_STATE);
  }, []);

  return {
    state,
    startImport,
    cancelImport,
    resetImport,
    isImporting: state.phase === 'importing',
    isComplete: state.phase === 'complete',
    isIdle: state.phase === 'idle',
  };
}
