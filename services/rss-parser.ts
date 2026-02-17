/**
 * RSS/Atom Parser
 *
 * Parses RSS 2.0, RSS 1.0, and Atom feeds.
 * Supports feed discovery and OPML import.
 */

import type { RSSEntry, RSSFeedInfo, OPMLFeed } from '@/lib/types';
import { RSS_FEED_DISCOVERY_PATHS } from '@/lib/config';

// ── Feed Parsing ────────────────────────────────────────────────────────────

/** Parse an RSS or Atom feed from XML text */
export function parseFeed(xml: string, feedUrl: string): { info: RSSFeedInfo; entries: RSSEntry[] } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');

  // Check for parse errors
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid XML: ' + parseError.textContent?.slice(0, 100));
  }

  const root = doc.documentElement;

  // Detect feed type
  if (root.tagName === 'feed' || root.namespaceURI?.includes('Atom')) {
    return parseAtom(doc, feedUrl);
  }

  if (root.tagName === 'rss' || root.querySelector('channel')) {
    return parseRSS(doc, feedUrl);
  }

  // Try RDF (RSS 1.0)
  if (root.tagName === 'rdf:RDF' || root.tagName === 'RDF') {
    return parseRDF(doc, feedUrl);
  }

  throw new Error('Unrecognized feed format');
}

/** Parse RSS 2.0 */
function parseRSS(doc: Document, feedUrl: string): { info: RSSFeedInfo; entries: RSSEntry[] } {
  const channel = doc.querySelector('channel');
  if (!channel) throw new Error('No channel element found');

  const info: RSSFeedInfo = {
    title: getTextContent(channel, 'title') || 'Untitled Feed',
    url: feedUrl,
    description: getTextContent(channel, 'description') || undefined,
    entryCount: 0,
  };

  const items = channel.querySelectorAll('item');
  const entries: RSSEntry[] = [];

  for (const item of items) {
    const link = getTextContent(item, 'link');
    if (!link) continue;

    const enclosure = item.querySelector('enclosure');
    const isEnclosure = !!enclosure;

    entries.push({
      url: link,
      title: getTextContent(item, 'title') || link,
      author: getTextContent(item, 'author') || getTextContent(item, 'dc\\:creator') || undefined,
      publishedAt: getTextContent(item, 'pubDate') || getTextContent(item, 'dc\\:date') || undefined,
      summary: getTextContent(item, 'description')?.slice(0, 200) || undefined,
      isEnclosure,
      selected: !isEnclosure,
    });
  }

  info.entryCount = entries.length;
  return { info, entries };
}

/** Parse Atom */
function parseAtom(doc: Document, feedUrl: string): { info: RSSFeedInfo; entries: RSSEntry[] } {
  const feed = doc.documentElement;

  const info: RSSFeedInfo = {
    title: getTextContent(feed, 'title') || 'Untitled Feed',
    url: feedUrl,
    description: getTextContent(feed, 'subtitle') || undefined,
    entryCount: 0,
  };

  const items = feed.querySelectorAll('entry');
  const entries: RSSEntry[] = [];

  for (const item of items) {
    // Atom links use href attribute
    const linkEl = item.querySelector('link[rel="alternate"], link:not([rel])');
    const link = linkEl?.getAttribute('href');
    if (!link) continue;

    // Resolve relative URLs
    const absoluteUrl = resolveUrl(link, feedUrl);

    entries.push({
      url: absoluteUrl,
      title: getTextContent(item, 'title') || absoluteUrl,
      author: getTextContent(item, 'author > name') || undefined,
      publishedAt: getTextContent(item, 'published') || getTextContent(item, 'updated') || undefined,
      summary: getTextContent(item, 'summary')?.slice(0, 200) || undefined,
      selected: true,
    });
  }

  info.entryCount = entries.length;
  return { info, entries };
}

/** Parse RDF / RSS 1.0 */
function parseRDF(doc: Document, feedUrl: string): { info: RSSFeedInfo; entries: RSSEntry[] } {
  const info: RSSFeedInfo = {
    title: getTextContent(doc.documentElement, 'channel > title') || 'Untitled Feed',
    url: feedUrl,
    description: getTextContent(doc.documentElement, 'channel > description') || undefined,
    entryCount: 0,
  };

  const items = doc.querySelectorAll('item');
  const entries: RSSEntry[] = [];

  for (const item of items) {
    const link = getTextContent(item, 'link');
    if (!link) continue;

    entries.push({
      url: link,
      title: getTextContent(item, 'title') || link,
      author: getTextContent(item, 'dc\\:creator') || undefined,
      publishedAt: getTextContent(item, 'dc\\:date') || undefined,
      summary: getTextContent(item, 'description')?.slice(0, 200) || undefined,
      selected: true,
    });
  }

  info.entryCount = entries.length;
  return { info, entries };
}

// ── Feed Discovery ──────────────────────────────────────────────────────────

/** Try to discover feed URLs from a website URL */
export async function discoverFeeds(websiteUrl: string): Promise<string[]> {
  const feeds: string[] = [];

  // Try common feed paths
  for (const path of RSS_FEED_DISCOVERY_PATHS) {
    try {
      const url = new URL(path, websiteUrl).toString();
      const response = await fetch(url, { method: 'HEAD' });
      if (response.ok) {
        const contentType = response.headers.get('content-type') || '';
        if (
          contentType.includes('xml') ||
          contentType.includes('rss') ||
          contentType.includes('atom')
        ) {
          feeds.push(url);
        }
      }
    } catch {
      // Ignore fetch errors
    }
  }

  // Try to fetch the HTML page and look for <link rel="alternate"> tags
  try {
    const response = await fetch(websiteUrl);
    const html = await response.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const links = doc.querySelectorAll(
      'link[rel="alternate"][type*="rss"], link[rel="alternate"][type*="atom"], link[rel="alternate"][type*="xml"]',
    );
    for (const link of links) {
      const href = link.getAttribute('href');
      if (href) {
        feeds.push(resolveUrl(href, websiteUrl));
      }
    }
  } catch {
    // Ignore errors
  }

  // Deduplicate
  return [...new Set(feeds)];
}

/** Fetch and parse a feed from a URL */
export async function fetchFeed(url: string): Promise<{ info: RSSFeedInfo; entries: RSSEntry[] }> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch feed: ${response.status} ${response.statusText}`);
  }
  const xml = await response.text();
  return parseFeed(xml, url);
}

// ── OPML Parsing ────────────────────────────────────────────────────────────

/** Parse an OPML file to extract feed URLs */
export function parseOPML(xml: string): OPMLFeed[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');

  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid OPML XML');
  }

  const outlines = doc.querySelectorAll('outline[xmlUrl], outline[xmlurl]');
  const feeds: OPMLFeed[] = [];

  for (const outline of outlines) {
    const xmlUrl = outline.getAttribute('xmlUrl') || outline.getAttribute('xmlurl');
    if (!xmlUrl) continue;

    feeds.push({
      title: outline.getAttribute('title') || outline.getAttribute('text') || xmlUrl,
      xmlUrl,
      htmlUrl: outline.getAttribute('htmlUrl') || outline.getAttribute('htmlurl') || undefined,
    });
  }

  return feeds;
}

// ── Date Filtering ──────────────────────────────────────────────────────────

/** Filter entries by date range */
export function filterByDateRange(entries: RSSEntry[], maxAgeMs: number): RSSEntry[] {
  if (maxAgeMs === Infinity) return entries;

  const cutoff = Date.now() - maxAgeMs;
  return entries.filter((entry) => {
    if (!entry.publishedAt) return true; // Include entries without dates
    const date = new Date(entry.publishedAt).getTime();
    return !isNaN(date) && date >= cutoff;
  });
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function getTextContent(parent: Element | Document, selector: string): string | null {
  const el = parent.querySelector(selector);
  return el?.textContent?.trim() || null;
}

function resolveUrl(href: string, base: string): string {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
}
