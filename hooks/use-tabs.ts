import { useState, useEffect, useCallback } from 'react';
import type { CollectedTab } from '@/lib/types';
import { collectTabs } from '@/services/tab-collector';

/**
 * Hook for managing browser tab collection.
 */
export function useTabs(currentWindowOnly = false) {
  const [tabs, setTabs] = useState<CollectedTab[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const collected = await collectTabs(currentWindowOnly);
      setTabs(collected);
    } catch (err) {
      console.error('Failed to collect tabs:', err);
    } finally {
      setLoading(false);
    }
  }, [currentWindowOnly]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggleTab = useCallback((tabId: number) => {
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === tabId ? { ...tab, selected: !tab.selected } : tab,
      ),
    );
  }, []);

  const selectAll = useCallback(() => {
    setTabs((prev) => prev.map((tab) => ({ ...tab, selected: true })));
  }, []);

  const deselectAll = useCallback(() => {
    setTabs((prev) => prev.map((tab) => ({ ...tab, selected: false })));
  }, []);

  const selectedUrls = tabs.filter((t) => t.selected).map((t) => t.url);

  return {
    tabs,
    loading,
    refresh,
    toggleTab,
    selectAll,
    deselectAll,
    selectedUrls,
    selectedCount: selectedUrls.length,
  };
}
