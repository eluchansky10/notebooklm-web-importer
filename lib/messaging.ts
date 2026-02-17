import type {
  Message,
  MessageType,
  ImportState,
  StartImportPayload,
  NLMAutomationCommand,
  NLMAutomationResult,
  SelfTestResult,
  ExtractedLink,
} from './types';

/** Send a message to the background service worker */
export function sendToBackground<T = unknown>(
  type: MessageType,
  payload?: T,
): Promise<unknown> {
  return chrome.runtime.sendMessage({ type, payload } satisfies Message<T>);
}

/** Send a message to a specific tab's content script */
export function sendToTab<T = unknown>(
  tabId: number,
  type: MessageType,
  payload?: T,
): Promise<unknown> {
  return chrome.tabs.sendMessage(tabId, { type, payload } satisfies Message<T>);
}

/** Type-safe message sender helpers */
export const messages = {
  startImport(payload: StartImportPayload) {
    return sendToBackground('START_IMPORT', payload);
  },

  cancelImport() {
    return sendToBackground('CANCEL_IMPORT');
  },

  getImportState(): Promise<ImportState> {
    return sendToBackground('GET_IMPORT_STATE') as Promise<ImportState>;
  },

  runSelfTest(): Promise<SelfTestResult> {
    return sendToBackground('RUN_SELF_TEST') as Promise<SelfTestResult>;
  },

  openFullApp() {
    return sendToBackground('OPEN_FULL_APP');
  },

  /** Sent to NLM content script */
  automationCommand(tabId: number, command: NLMAutomationCommand): Promise<NLMAutomationResult> {
    return sendToTab(tabId, 'NLM_AUTOMATION_COMMAND', command) as Promise<NLMAutomationResult>;
  },

  /** Sent to page content script to extract links */
  extractPageLinks(tabId: number): Promise<ExtractedLink[]> {
    return sendToTab(tabId, 'EXTRACT_PAGE_LINKS') as Promise<ExtractedLink[]>;
  },
} as const;
