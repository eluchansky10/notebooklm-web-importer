/**
 * Page Links Content Script
 *
 * Injected into any page to extract links.
 * Responds to EXTRACT_PAGE_LINKS messages from the popup/app.
 */

import type { Message } from '@/lib/types';
import { extractPageLinks } from '@/services/page-link-extractor';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  registration: 'runtime',

  main() {
    console.log('[NLM Importer] Page links content script loaded');

    chrome.runtime.onMessage.addListener(
      (message: Message, _sender, sendResponse) => {
        if (message.type !== 'EXTRACT_PAGE_LINKS') return;

        try {
          const links = extractPageLinks();
          sendResponse(links);
        } catch (err) {
          console.error('[NLM Importer] Link extraction error:', err);
          sendResponse([]);
        }

        return true;
      },
    );
  },
});
