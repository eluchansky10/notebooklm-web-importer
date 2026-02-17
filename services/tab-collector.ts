import type { CollectedTab } from '@/lib/types';
import { EXCLUDED_TAB_PATTERNS } from '@/lib/config';

/** Check if a tab URL should be excluded */
function isExcludedUrl(url: string | undefined): boolean {
  if (!url) return true;
  return EXCLUDED_TAB_PATTERNS.some((pattern) => pattern.test(url));
}

/** Collect open browser tabs, optionally filtered to current window */
export async function collectTabs(currentWindowOnly = false): Promise<CollectedTab[]> {
  const queryOptions: chrome.tabs.QueryInfo = {};
  if (currentWindowOnly) {
    queryOptions.currentWindow = true;
  }

  const tabs = await chrome.tabs.query(queryOptions);

  return tabs
    .filter((tab) => tab.id != null && tab.url && !isExcludedUrl(tab.url))
    .map((tab) => ({
      id: tab.id!,
      url: tab.url!,
      title: tab.title || tab.url!,
      favIconUrl: tab.favIconUrl,
      windowId: tab.windowId,
      selected: true,
    }));
}

/** Get the active tab in the current window */
export async function getActiveTab(): Promise<chrome.tabs.Tab | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab ?? null;
}

/** Count valid (non-excluded) tabs */
export async function countValidTabs(): Promise<number> {
  const tabs = await collectTabs(false);
  return tabs.length;
}
