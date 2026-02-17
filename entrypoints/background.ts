/**
 * Background Service Worker
 *
 * Central message hub for the extension.
 * Routes messages between popup, full-page app, and content scripts.
 * Manages the import engine lifecycle.
 */

import type { Message, StartImportPayload, CapturedRequest } from '@/lib/types';
import { startImport, cancelImport, getState, resumeImport } from '@/services/import-engine';
import { getImportState, saveCapturedRequest } from '@/services/storage';
import { ensureNLMTab, injectNLMContentScript } from '@/services/notebooklm-bridge';

export default defineBackground(() => {
  // ── Message Router ──────────────────────────────────────────────────────

  chrome.runtime.onMessage.addListener(
    (message: Message, _sender, sendResponse) => {
      handleMessage(message)
        .then(sendResponse)
        .catch((err) => {
          console.error('Message handler error:', err);
          sendResponse({ error: err instanceof Error ? err.message : 'Unknown error' });
        });

      // Return true to indicate async response
      return true;
    },
  );

  async function handleMessage(message: Message): Promise<unknown> {
    switch (message.type) {
      case 'START_IMPORT': {
        const payload = message.payload as StartImportPayload;
        await startImport(payload);
        return { success: true };
      }

      case 'CANCEL_IMPORT': {
        await cancelImport();
        return { success: true };
      }

      case 'GET_IMPORT_STATE': {
        return getState();
      }

      case 'RUN_SELF_TEST': {
        // Find or create NLM tab and run self-test via content script
        const tab = await ensureNLMTab();
        await injectNLMContentScript(tab.id!);
        // Give content script time to initialize
        await new Promise((r) => setTimeout(r, 1000));
        const result = await chrome.tabs.sendMessage(tab.id!, {
          type: 'NLM_AUTOMATION_COMMAND',
          payload: { action: 'selfTest' },
        });
        return result;
      }

      case 'NLM_PRIME_CAPTURED': {
        const captured = message.payload as CapturedRequest;
        await saveCapturedRequest(captured);
        return { success: true };
      }

      case 'OPEN_FULL_APP': {
        await chrome.tabs.create({
          url: chrome.runtime.getURL('/app.html'),
        });
        return { success: true };
      }

      case 'INJECT_NLM_SCRIPTS': {
        const tab = await ensureNLMTab();
        await injectNLMContentScript(tab.id!);
        return { success: true, tabId: tab.id };
      }

      default:
        console.warn('Unknown message type:', message.type);
        return { error: 'Unknown message type' };
    }
  }

  // ── Startup: Resume interrupted imports ─────────────────────────────────

  (async () => {
    const state = await getImportState();
    if (state.phase === 'importing') {
      console.log('Resuming interrupted import...');
      await resumeImport();
    }
  })();
});
