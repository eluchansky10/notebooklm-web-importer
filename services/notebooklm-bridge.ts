/**
 * NotebookLM Bridge
 *
 * Manages the NLM tab: finding/creating it, injecting scripts,
 * and coordinating between the service worker and content scripts.
 */

import { NLM_BASE_URL } from '@/lib/config';

/** Find an existing NLM tab */
export async function findNLMTab(): Promise<chrome.tabs.Tab | null> {
  const tabs = await chrome.tabs.query({ url: `${NLM_BASE_URL}/*` });
  return tabs[0] ?? null;
}

/** Find or create an NLM tab, returning the tab */
export async function ensureNLMTab(): Promise<chrome.tabs.Tab> {
  const existing = await findNLMTab();
  if (existing?.id) {
    // Focus the existing tab
    await chrome.tabs.update(existing.id, { active: true });
    await chrome.windows.update(existing.windowId, { focused: true });
    return existing;
  }

  // Create a new tab
  const tab = await chrome.tabs.create({ url: NLM_BASE_URL, active: true });
  // Wait for the tab to finish loading
  await waitForTabLoad(tab.id!);
  return tab;
}

/** Wait for a tab to finish loading */
export function waitForTabLoad(tabId: number, timeout = 30000): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      reject(new Error('Tab load timeout'));
    }, timeout);

    const listener = (
      updatedTabId: number,
      changeInfo: chrome.tabs.TabChangeInfo,
    ) => {
      if (updatedTabId === tabId && changeInfo.status === 'complete') {
        clearTimeout(timer);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    };

    chrome.tabs.onUpdated.addListener(listener);
  });
}

/** Inject the NLM content script into a tab */
export async function injectNLMContentScript(tabId: number): Promise<void> {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['/content-scripts/notebooklm.js'],
    });
  } catch (err) {
    console.error('Failed to inject NLM content script:', err);
    throw new Error('Failed to inject content script into NotebookLM tab');
  }
}

/** Check if a tab still exists */
export async function isTabAlive(tabId: number): Promise<boolean> {
  try {
    const tab = await chrome.tabs.get(tabId);
    return !!tab;
  } catch {
    return false;
  }
}

/** Inject the page link extractor content script into the active tab */
export async function injectPageLinksScript(tabId: number): Promise<void> {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['/content-scripts/page-links.js'],
    });
  } catch (err) {
    console.error('Failed to inject page links content script:', err);
    throw new Error('Failed to inject content script for link extraction');
  }
}
