/**
 * NotebookLM Fetch Interceptor
 *
 * This module is injected into the NLM page as a content script.
 * It intercepts fetch/XHR calls to capture the "add source" API request,
 * then replays it for batch imports.
 *
 * Strategy:
 * 1. User manually adds one source ("priming" step)
 * 2. We intercept the request and capture URL pattern, headers, body structure
 * 3. For subsequent URLs, we replay the same request with the URL substituted
 */

import type { CapturedRequest } from '@/lib/types';

// Patterns that indicate an "add source" API call
const ADD_SOURCE_PATTERNS = [
  /AddSource/i,
  /addsource/i,
  /source.*create/i,
  /CreateSource/i,
  /notebook.*source/i,
];

const URL_BODY_PATTERNS = [
  /https?:\/\/[^\s"']+/,
];

let interceptorInstalled = false;
let onCapture: ((req: CapturedRequest) => void) | null = null;

/** Install the fetch interceptor on the page */
export function installFetchInterceptor(
  captureCallback: (req: CapturedRequest) => void,
): void {
  if (interceptorInstalled) return;
  interceptorInstalled = true;
  onCapture = captureCallback;

  // We need to inject a script into the page context (not content script context)
  // to intercept fetch calls, since content scripts run in an isolated world.
  const script = document.createElement('script');
  script.textContent = getInterceptorCode();
  document.documentElement.appendChild(script);
  script.remove();

  // Listen for captured requests from the page context
  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    if (event.data?.type === '__NLM_IMPORTER_CAPTURED_REQUEST__') {
      const captured = event.data.payload as CapturedRequest;
      onCapture?.(captured);
    }
  });
}

/** Remove the interceptor */
export function removeFetchInterceptor(): void {
  interceptorInstalled = false;
  onCapture = null;
  // Post message to page context to restore original fetch
  window.postMessage({ type: '__NLM_IMPORTER_REMOVE_INTERCEPTOR__' }, '*');
}

/** Replay a captured request with a new URL */
export async function replayRequest(
  template: CapturedRequest,
  newUrl: string,
): Promise<{ success: boolean; status: number; error?: string }> {
  try {
    // Substitute the URL in the body
    const body = template.bodyTemplate.replace(
      /"(https?:\/\/[^"]+)"/,
      `"${newUrl}"`,
    );

    const response = await fetch(template.url, {
      method: template.method,
      headers: template.headers,
      body,
      credentials: 'include',
    });

    if (response.ok) {
      return { success: true, status: response.status };
    }

    return {
      success: false,
      status: response.status,
      error: `HTTP ${response.status}: ${response.statusText}`,
    };
  } catch (err) {
    return {
      success: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

/** Generate the interceptor code to inject into page context */
function getInterceptorCode(): string {
  const patterns = ADD_SOURCE_PATTERNS.map((p) => p.source).join('|');
  const urlPatterns = URL_BODY_PATTERNS.map((p) => p.source).join('|');

  return `
(function() {
  const ADD_SOURCE_RE = new RegExp('${patterns}', 'i');
  const URL_IN_BODY_RE = new RegExp('${urlPatterns}');

  const originalFetch = window.fetch;

  window.fetch = async function(...args) {
    const [input, init] = args;
    const url = typeof input === 'string' ? input : input instanceof Request ? input.url : '';
    const method = init?.method || (input instanceof Request ? input.method : 'GET');
    const body = init?.body;

    // Check if this looks like an add-source request
    if (method === 'POST' && body && (ADD_SOURCE_RE.test(url) || ADD_SOURCE_RE.test(String(body)))) {
      const bodyStr = typeof body === 'string' ? body : await new Response(body).text();

      if (URL_IN_BODY_RE.test(bodyStr)) {
        // Extract headers
        const headers = {};
        if (init?.headers) {
          if (init.headers instanceof Headers) {
            init.headers.forEach((v, k) => { headers[k] = v; });
          } else if (Array.isArray(init.headers)) {
            init.headers.forEach(([k, v]) => { headers[k] = v; });
          } else {
            Object.assign(headers, init.headers);
          }
        }

        window.postMessage({
          type: '__NLM_IMPORTER_CAPTURED_REQUEST__',
          payload: {
            url: url,
            method: method,
            headers: headers,
            bodyTemplate: bodyStr,
            urlFieldPath: 'auto',
            capturedAt: Date.now(),
          }
        }, '*');
      }
    }

    return originalFetch.apply(this, args);
  };

  // Listen for removal
  window.addEventListener('message', function(event) {
    if (event.data?.type === '__NLM_IMPORTER_REMOVE_INTERCEPTOR__') {
      window.fetch = originalFetch;
    }
  });
})();
  `.trim();
}
