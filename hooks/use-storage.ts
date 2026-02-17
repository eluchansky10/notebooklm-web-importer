import { useState, useEffect } from 'react';
import type { StorageSchema } from '@/lib/types';
import { onStorageChange } from '@/services/storage';

/**
 * Reactive hook for chrome.storage.local values.
 * Automatically updates when the value changes.
 */
export function useStorage<K extends keyof StorageSchema>(
  key: K,
  defaultValue: StorageSchema[K],
): [StorageSchema[K], (value: StorageSchema[K]) => Promise<void>] {
  const [value, setValue] = useState<StorageSchema[K]>(defaultValue);

  useEffect(() => {
    // Load initial value
    chrome.storage.local.get(key).then((result) => {
      if (result[key] !== undefined) {
        setValue(result[key] as StorageSchema[K]);
      }
    });

    // Subscribe to changes
    const unsubscribe = onStorageChange(key, (newValue) => {
      if (newValue !== undefined) {
        setValue(newValue);
      }
    });

    return unsubscribe;
  }, [key]);

  const setStorageValue = async (newValue: StorageSchema[K]) => {
    await chrome.storage.local.set({ [key]: newValue });
    setValue(newValue);
  };

  return [value, setStorageValue];
}
