/**
 * NotebookLM DOM Automation (Tier 2 Fallback)
 *
 * Automates the NLM UI by clicking through the Add Source flow.
 * Uses multi-strategy selector resolution for resilience.
 */

import type { SelectorStrategy, NLMElement, SelfTestResult, NLMAutomationResult } from '@/lib/types';
import { NLM_ELEMENTS, DELAYS } from '@/lib/config';
import { delay, isVisible } from '@/lib/utils';

// ── Element Finding ─────────────────────────────────────────────────────────

/** Find an element using multiple strategies in priority order */
export function findElement(elementDef: NLMElement): HTMLElement | null {
  for (const strategy of elementDef.strategies) {
    const el = findByStrategy(strategy);
    if (el && isVisible(el)) return el;
  }
  return null;
}

function findByStrategy(strategy: SelectorStrategy): HTMLElement | null {
  switch (strategy.type) {
    case 'css':
      return document.querySelector<HTMLElement>(strategy.value);

    case 'text': {
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_ELEMENT,
        {
          acceptNode(node) {
            const el = node as HTMLElement;
            if (el.children.length > 0) return NodeFilter.FILTER_SKIP;
            const text = el.textContent?.trim() ?? '';
            if (text === strategy.value || text.toLowerCase() === strategy.value.toLowerCase()) {
              return NodeFilter.FILTER_ACCEPT;
            }
            return NodeFilter.FILTER_SKIP;
          },
        },
      );
      const node = walker.nextNode();
      if (node) {
        // Walk up to find clickable parent (button, a, etc.)
        let el = node as HTMLElement;
        while (el && !isClickable(el) && el.parentElement) {
          el = el.parentElement;
        }
        return el;
      }
      return null;
    }

    case 'aria': {
      return document.querySelector<HTMLElement>(`[aria-label="${strategy.value}"], [aria-label*="${strategy.value}"]`);
    }

    case 'role': {
      const [role, name] = strategy.value.split(':');
      const candidates = document.querySelectorAll<HTMLElement>(`[role="${role}"]`);
      for (const el of candidates) {
        if (name && el.textContent?.trim().includes(name)) return el;
      }
      return candidates[0] ?? null;
    }
  }
  return null;
}

function isClickable(el: HTMLElement): boolean {
  const tag = el.tagName.toLowerCase();
  return tag === 'button' || tag === 'a' || tag === 'input' || el.hasAttribute('role') || el.hasAttribute('tabindex');
}

// ── Wait for Element ────────────────────────────────────────────────────────

/** Poll until an element appears or timeout */
export async function waitForElement(
  elementDef: NLMElement,
  timeout = DELAYS.ELEMENT_TIMEOUT,
): Promise<HTMLElement | null> {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const el = findElement(elementDef);
    if (el) return el;
    await delay(DELAYS.ELEMENT_POLL_INTERVAL);
  }
  return null;
}

/** Wait for an element to disappear (dialog close) */
export async function waitForElementGone(
  elementDef: NLMElement,
  timeout = DELAYS.DIALOG_CLOSE_WAIT,
): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const el = findElement(elementDef);
    if (!el) return true;
    await delay(DELAYS.ELEMENT_POLL_INTERVAL);
  }
  return false;
}

// ── Angular-Safe Input ──────────────────────────────────────────────────────

/** Set an input value in a way that triggers Angular's change detection */
export function setInputValue(input: HTMLInputElement, value: string): void {
  // Use native property setter to bypass Angular's getter/setter
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;

  if (nativeInputValueSetter) {
    nativeInputValueSetter.call(input, value);
  } else {
    input.value = value;
  }

  // Dispatch events that Angular listens for
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
}

// ── Click Helper ────────────────────────────────────────────────────────────

function clickElement(el: HTMLElement): void {
  el.scrollIntoView({ behavior: 'instant', block: 'center' });
  el.focus();
  el.click();
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

// ── Import Single URL (DOM Automation) ──────────────────────────────────────

export async function importSingleUrl(url: string): Promise<NLMAutomationResult> {
  try {
    // Step 1: Click "Add Source" button
    const addBtn = await waitForElement(NLM_ELEMENTS.addSourceButton);
    if (!addBtn) {
      return { success: false, error: 'Add Source button not found' };
    }
    clickElement(addBtn);
    await delay(DELAYS.AFTER_CLICK);

    // Step 2: Wait for dialog and select "Website" option
    const websiteOption = await waitForElement(NLM_ELEMENTS.websiteLinkOption, DELAYS.DIALOG_OPEN_WAIT);
    if (!websiteOption) {
      return { success: false, error: 'Website/Link option not found in dialog' };
    }
    clickElement(websiteOption);
    await delay(DELAYS.AFTER_CLICK);

    // Step 3: Find URL input and enter the URL
    const urlInput = await waitForElement(NLM_ELEMENTS.urlInput);
    if (!urlInput) {
      return { success: false, error: 'URL input field not found' };
    }
    setInputValue(urlInput as HTMLInputElement, url);
    await delay(DELAYS.AFTER_CLICK);

    // Step 4: Click Submit
    const submitBtn = await waitForElement(NLM_ELEMENTS.submitButton);
    if (!submitBtn) {
      return { success: false, error: 'Submit button not found' };
    }
    clickElement(submitBtn);

    // Step 5: Wait for dialog to close (success) or error
    const dialogClosed = await waitForElementGone(NLM_ELEMENTS.dialog);

    if (!dialogClosed) {
      // Check for error message
      const errorEl = findElement(NLM_ELEMENTS.errorMessage);
      if (errorEl) {
        const errorText = errorEl.textContent?.trim() || 'Unknown error';
        // Try to dismiss dialog
        const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
        document.dispatchEvent(escEvent);
        return { success: false, error: `NLM rejected URL: ${errorText}` };
      }
      // Timeout — try pressing Escape
      const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      document.dispatchEvent(escEvent);
      return { success: false, error: 'Import timed out — dialog did not close' };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown automation error',
    };
  }
}

// ── Self-Test ───────────────────────────────────────────────────────────────

/** Non-destructive test: verify NLM selectors resolve without importing */
export async function selfTest(): Promise<SelfTestResult> {
  const elementsFound: string[] = [];
  const elementsMissing: string[] = [];

  // Check login state
  const loginEl = findElement(NLM_ELEMENTS.loginIndicator);
  if (loginEl) {
    return {
      success: false,
      elementsFound: [],
      elementsMissing: ['Not logged in — login page detected'],
      timestamp: Date.now(),
    };
  }

  // Check Add Source button
  const addBtn = findElement(NLM_ELEMENTS.addSourceButton);
  if (addBtn) {
    elementsFound.push('Add Source button');

    // Click to open dialog (we'll close it without submitting)
    clickElement(addBtn);
    await delay(DELAYS.AFTER_CLICK);

    // Check for website option
    const websiteOption = await waitForElement(NLM_ELEMENTS.websiteLinkOption, 3000);
    if (websiteOption) {
      elementsFound.push('Website/Link option');

      clickElement(websiteOption);
      await delay(DELAYS.AFTER_CLICK);

      const urlInput = await waitForElement(NLM_ELEMENTS.urlInput, 3000);
      if (urlInput) elementsFound.push('URL input');
      else elementsMissing.push('URL input');

      const submitBtn = await waitForElement(NLM_ELEMENTS.submitButton, 3000);
      if (submitBtn) elementsFound.push('Submit button');
      else elementsMissing.push('Submit button');
    } else {
      elementsMissing.push('Website/Link option');
    }

    // Close the dialog without submitting
    const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
    document.dispatchEvent(escEvent);
    await delay(300);
    // Try pressing escape again to ensure dialog is closed
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  } else {
    elementsMissing.push('Add Source button');
  }

  return {
    success: elementsMissing.length === 0,
    elementsFound,
    elementsMissing,
    timestamp: Date.now(),
  };
}

/** Check if user is logged in to NLM */
export function checkLogin(): boolean {
  const loginEl = findElement(NLM_ELEMENTS.loginIndicator);
  return !loginEl;
}
