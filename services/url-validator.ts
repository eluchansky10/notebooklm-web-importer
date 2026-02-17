import type { ValidatedUrl } from '@/lib/types';
import { VALID_PROTOCOLS } from '@/lib/config';

/** Validate and normalize a single URL */
export function validateUrl(raw: string): ValidatedUrl {
  const trimmed = raw.trim();

  if (!trimmed) {
    return { original: raw, normalized: '', valid: false, error: 'Empty URL' };
  }

  // Auto-prepend https:// if no protocol
  let urlStr = trimmed;
  if (!/^https?:\/\//i.test(urlStr)) {
    urlStr = 'https://' + urlStr;
  }

  try {
    const parsed = new URL(urlStr);

    if (!VALID_PROTOCOLS.includes(parsed.protocol)) {
      return { original: raw, normalized: urlStr, valid: false, error: `Invalid protocol: ${parsed.protocol}` };
    }

    if (!parsed.hostname.includes('.')) {
      return { original: raw, normalized: urlStr, valid: false, error: 'Invalid hostname' };
    }

    // Normalize: lowercase host, remove trailing slash on path-only URLs, remove fragment
    parsed.hash = '';
    let normalized = parsed.toString();
    if (parsed.pathname === '/' && !raw.endsWith('/')) {
      normalized = normalized.replace(/\/$/, '');
    }

    return { original: raw, normalized, valid: true };
  } catch {
    return { original: raw, normalized: urlStr, valid: false, error: 'Invalid URL format' };
  }
}

/** Parse multi-line/comma/space-separated URL input into individual URLs */
export function parseUrlInput(input: string): string[] {
  return input
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** Validate an array of URLs, marking duplicates */
export function validateUrls(rawUrls: string[]): ValidatedUrl[] {
  const seen = new Set<string>();
  return rawUrls.map((raw) => {
    const result = validateUrl(raw);
    if (result.valid) {
      if (seen.has(result.normalized)) {
        return { ...result, isDuplicate: true };
      }
      seen.add(result.normalized);
    }
    return result;
  });
}

/** Deduplicate and return only valid, unique URLs */
export function getUniqueValidUrls(rawUrls: string[]): string[] {
  const validated = validateUrls(rawUrls);
  return validated
    .filter((v) => v.valid && !v.isDuplicate)
    .map((v) => v.normalized);
}
