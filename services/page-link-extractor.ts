/**
 * Page Link Extractor
 *
 * Extracts and categorizes all links from the current page DOM.
 * Injected into pages via content script.
 */

import type { ExtractedLink, LinkCategory } from '@/lib/types';
import { DOCUMENT_EXTENSIONS, MEDIA_EXTENSIONS } from '@/lib/config';
import { extractDomain } from '@/lib/utils';

/** Extract all links from the current page */
export function extractPageLinks(): ExtractedLink[] {
  const anchors = document.querySelectorAll<HTMLAnchorElement>('a[href]');
  const currentDomain = window.location.hostname;
  const seen = new Set<string>();
  const links: ExtractedLink[] = [];

  for (const anchor of anchors) {
    const href = anchor.href;

    // Skip fragment-only, javascript:, mailto:, tel: links
    if (
      !href ||
      href.startsWith('javascript:') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      href === window.location.href + '#' ||
      href === '#'
    ) {
      continue;
    }

    // Skip data: and blob: URLs
    if (href.startsWith('data:') || href.startsWith('blob:')) continue;

    // Only http/https
    try {
      const parsed = new URL(href);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
    } catch {
      continue;
    }

    // Normalize: remove fragment
    let normalized: string;
    try {
      const url = new URL(href);
      url.hash = '';
      normalized = url.toString();
    } catch {
      continue;
    }

    // Deduplicate
    if (seen.has(normalized)) continue;
    seen.add(normalized);

    const domain = extractDomain(normalized);
    const category = categorizeLink(normalized, domain, currentDomain);
    const text = anchor.textContent?.trim() || anchor.title || '';

    links.push({
      url: normalized,
      text: text.slice(0, 200), // Truncate long text
      category,
      domain,
      selected: category !== 'media', // Pre-select non-media links
    });
  }

  return links;
}

/** Categorize a link */
function categorizeLink(
  url: string,
  domain: string,
  currentDomain: string,
): LinkCategory {
  const pathname = new URL(url).pathname.toLowerCase();

  // Check for document extensions
  if (DOCUMENT_EXTENSIONS.some((ext) => pathname.endsWith(ext))) {
    return 'document';
  }

  // Check for media extensions
  if (MEDIA_EXTENSIONS.some((ext) => pathname.endsWith(ext))) {
    return 'media';
  }

  // Internal vs external
  if (domain === currentDomain || domain.endsWith('.' + currentDomain)) {
    return 'internal';
  }

  return 'external';
}

/** Filter links by category */
export function filterByCategory(
  links: ExtractedLink[],
  categories: LinkCategory[],
): ExtractedLink[] {
  return links.filter((link) => categories.includes(link.category));
}

/** Filter links by domain keyword */
export function filterByDomain(links: ExtractedLink[], keyword: string): ExtractedLink[] {
  const lower = keyword.toLowerCase();
  return links.filter((link) => link.domain.toLowerCase().includes(lower));
}

/** Filter links by text/URL keyword */
export function filterByKeyword(links: ExtractedLink[], keyword: string): ExtractedLink[] {
  const lower = keyword.toLowerCase();
  return links.filter(
    (link) =>
      link.url.toLowerCase().includes(lower) ||
      link.text.toLowerCase().includes(lower),
  );
}
