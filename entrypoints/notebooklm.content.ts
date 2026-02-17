/**
 * NotebookLM Content Script
 *
 * Injected into notebooklm.google.com pages.
 * Handles both fetch interception and DOM automation.
 */

import type { Message, NLMAutomationCommand, NLMAutomationResult, CapturedRequest } from '@/lib/types';
import { installFetchInterceptor } from '@/services/notebooklm-fetch-interceptor';
import { importSingleUrl, selfTest, checkLogin } from '@/services/notebooklm-automation';

export default defineContentScript({
  matches: ['https://notebooklm.google.com/*'],
  runAt: 'document_idle',

  main() {
    console.log('[NLM Importer] Content script loaded on NotebookLM');

    // Install fetch interceptor to capture API calls
    installFetchInterceptor((captured: CapturedRequest) => {
      console.log('[NLM Importer] Captured add-source request:', captured.url);
      // Forward to background
      chrome.runtime.sendMessage({
        type: 'NLM_PRIME_CAPTURED',
        payload: captured,
      });
    });

    // Listen for commands from the background service worker
    chrome.runtime.onMessage.addListener(
      (message: Message, _sender, sendResponse) => {
        const command = message.payload as NLMAutomationCommand;

        if (message.type !== 'NLM_AUTOMATION_COMMAND') return;

        handleCommand(command)
          .then(sendResponse)
          .catch((err) => {
            sendResponse({
              success: false,
              error: err instanceof Error ? err.message : 'Unknown error',
            } satisfies NLMAutomationResult);
          });

        return true; // async response
      },
    );

    async function handleCommand(command: NLMAutomationCommand): Promise<NLMAutomationResult | ReturnType<typeof selfTest>> {
      switch (command.action) {
        case 'importUrl': {
          if (!command.url) {
            return { success: false, error: 'No URL provided' };
          }
          return importSingleUrl(command.url);
        }

        case 'selfTest': {
          return selfTest();
        }

        case 'checkLogin': {
          return { success: checkLogin() };
        }

        default:
          return { success: false, error: `Unknown action: ${command.action}` };
      }
    }
  },
});
