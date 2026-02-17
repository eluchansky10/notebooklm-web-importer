/**
 * Import Engine — Batch Orchestrator
 *
 * Runs the import loop in the service worker.
 * Manages state machine, retries, and checkpoint persistence.
 */

import type {
  ImportState,
  ImportItem,
  ImportPhase,
  AutomationMode,
  CapturedRequest,
  StartImportPayload,
} from '@/lib/types';
import { INITIAL_IMPORT_STATE } from '@/lib/types';
import { DELAYS } from '@/lib/config';
import { delay, uid } from '@/lib/utils';
import { saveImportState, getImportState, getCapturedRequest, addImportHistory, getSettings } from './storage';
import { ensureNLMTab, injectNLMContentScript, isTabAlive } from './notebooklm-bridge';
import { messages } from '@/lib/messaging';

let currentState: ImportState = { ...INITIAL_IMPORT_STATE };
let abortController: AbortController | null = null;
let nlmTabId: number | null = null;

// ── State Management ────────────────────────────────────────────────────────

export function getState(): ImportState {
  return { ...currentState };
}

async function setState(updates: Partial<ImportState>): Promise<void> {
  currentState = { ...currentState, ...updates };
  await saveImportState(currentState);
}

async function setItemStatus(
  index: number,
  status: ImportItem['status'],
  error?: string,
): Promise<void> {
  const items = [...currentState.items];
  items[index] = { ...items[index], status, error };
  await setState({ items });
}

// ── Import Flow ─────────────────────────────────────────────────────────────

export async function startImport(payload: StartImportPayload): Promise<void> {
  if (currentState.phase === 'importing') {
    throw new Error('Import already in progress');
  }

  abortController = new AbortController();

  const items = payload.items.map((item) => ({
    ...item,
    id: item.id || uid(),
    status: 'pending' as const,
    retries: 0,
  }));

  await setState({
    phase: 'importing',
    items,
    currentIndex: 0,
    totalCount: items.length,
    successCount: 0,
    errorCount: 0,
    skippedCount: 0,
    startedAt: Date.now(),
    completedAt: undefined,
    automationMode: payload.preferredMode,
  });

  try {
    // Ensure NLM tab is open and ready
    const nlmTab = await ensureNLMTab();
    nlmTabId = nlmTab.id!;

    // Inject content script
    await injectNLMContentScript(nlmTabId);
    await delay(1000); // Let content script initialize

    // Determine automation mode
    let mode = payload.preferredMode;
    if (mode === 'fetch-intercept') {
      const captured = await getCapturedRequest();
      if (!captured) {
        console.warn('No captured request available, falling back to DOM automation');
        mode = 'dom-automation';
        await setState({ automationMode: mode });
      }
    }

    // Run the import loop
    await runImportLoop(mode);
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown error';
    await setState({ phase: 'error' });
    console.error('Import engine error:', error);
  }
}

export async function cancelImport(): Promise<void> {
  abortController?.abort();
  abortController = null;

  // Mark remaining pending items as skipped
  const items = currentState.items.map((item) =>
    item.status === 'pending' ? { ...item, status: 'skipped' as const } : item,
  );

  await setState({
    phase: 'complete',
    items,
    completedAt: Date.now(),
  });
}

export async function resumeImport(): Promise<void> {
  const savedState = await getImportState();
  if (savedState.phase !== 'importing') return;

  currentState = savedState;
  abortController = new AbortController();

  try {
    const nlmTab = await ensureNLMTab();
    nlmTabId = nlmTab.id!;
    await injectNLMContentScript(nlmTabId);
    await delay(1000);
    await runImportLoop(currentState.automationMode);
  } catch (err) {
    console.error('Resume import error:', err);
    await setState({ phase: 'error' });
  }
}

// ── Import Loop ─────────────────────────────────────────────────────────────

async function runImportLoop(mode: AutomationMode): Promise<void> {
  const settings = await getSettings();
  const importDelay = mode === 'fetch-intercept' ? settings.fetchModeDelay : settings.importDelay;

  for (let i = currentState.currentIndex; i < currentState.items.length; i++) {
    if (abortController?.signal.aborted) break;

    // Verify NLM tab is still alive
    if (nlmTabId && !(await isTabAlive(nlmTabId))) {
      try {
        const tab = await ensureNLMTab();
        nlmTabId = tab.id!;
        await injectNLMContentScript(nlmTabId);
        await delay(1000);
      } catch {
        await setState({ phase: 'error' });
        return;
      }
    }

    const item = currentState.items[i];
    if (item.status !== 'pending') continue;

    await setState({ currentIndex: i });
    await setItemStatus(i, 'importing');

    let success = false;
    let lastError = '';

    // Try with retries
    for (let attempt = 0; attempt <= settings.maxRetries; attempt++) {
      if (abortController?.signal.aborted) break;

      try {
        const result = await messages.automationCommand(nlmTabId!, {
          action: 'importUrl',
          url: item.url,
        });

        if (result.success) {
          success = true;
          break;
        }

        lastError = result.error || 'Unknown error';
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Communication error';
      }

      if (attempt < settings.maxRetries) {
        const retryDelay = settings.retryDelay * Math.pow(settings.backoffMultiplier, attempt);
        await delay(retryDelay);

        // Update retry count
        const items = [...currentState.items];
        items[i] = { ...items[i], retries: attempt + 1 };
        await setState({ items });
      }
    }

    if (success) {
      await setItemStatus(i, 'success');
      await setState({ successCount: currentState.successCount + 1 });
    } else {
      await setItemStatus(i, 'error', lastError);
      await setState({ errorCount: currentState.errorCount + 1 });
    }

    // Delay between imports
    if (i < currentState.items.length - 1 && !abortController?.signal.aborted) {
      await delay(importDelay);
    }
  }

  // Complete
  abortController = null;
  await setState({
    phase: 'complete',
    completedAt: Date.now(),
  });

  // Save to history
  await addImportHistory({
    id: uid(),
    timestamp: Date.now(),
    totalCount: currentState.totalCount,
    successCount: currentState.successCount,
    errorCount: currentState.errorCount,
    source: 'links', // Will be overridden by caller context
  });
}
