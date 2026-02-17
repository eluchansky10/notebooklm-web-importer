import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { fetchFeed, discoverFeeds, parseOPML, filterByDateRange } from '@/services/rss-parser';
import type { RSSEntry, RSSFeedInfo, OPMLFeed } from '@/lib/types';
import { RSS_DATE_RANGES } from '@/lib/config';
import { formatUrl } from '@/lib/utils';
import {
  Rss,
  ArrowRight,
  Loader2,
  Search,
  AlertCircle,
  Calendar,
  Upload,
  Headphones,
} from 'lucide-react';

interface RSSImportProps {
  onImport: (urls: string[]) => Promise<void>;
}

type DateRange = '7d' | '30d' | 'all';
type SortBy = 'feed' | 'date' | 'title';

export function RSSImport({ onImport }: RSSImportProps) {
  const [feedUrl, setFeedUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedInfo, setFeedInfo] = useState<RSSFeedInfo | null>(null);
  const [entries, setEntries] = useState<RSSEntry[]>([]);
  const [filter, setFilter] = useState('');
  const [dateRange, setDateRange] = useState<DateRange>('all');
  const [sortBy, setSortBy] = useState<SortBy>('feed');
  const [discoveredFeeds, setDiscoveredFeeds] = useState<string[]>([]);
  const [discovering, setDiscovering] = useState(false);

  const handleFetch = async () => {
    setLoading(true);
    setError(null);
    setFeedInfo(null);
    setEntries([]);
    setDiscoveredFeeds([]);

    try {
      const result = await fetchFeed(feedUrl);
      setFeedInfo(result.info);
      setEntries(result.entries);
    } catch {
      // Try feed discovery
      setDiscovering(true);
      try {
        const feeds = await discoverFeeds(feedUrl);
        if (feeds.length > 0) {
          setDiscoveredFeeds(feeds);
          setError(`No feed found at URL. Discovered ${feeds.length} possible feed(s):`);
        } else {
          setError('Could not parse or discover a feed at this URL');
        }
      } catch {
        setError('Failed to fetch or discover feed');
      } finally {
        setDiscovering(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOPMLUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const xml = e.target?.result as string;
        const feeds = parseOPML(xml);
        if (feeds.length === 0) {
          setError('No feeds found in OPML file');
          return;
        }
        // Fetch entries from all feeds
        setLoading(true);
        const allEntries: RSSEntry[] = [];
        let feedCount = 0;
        for (const feed of feeds) {
          try {
            const result = await fetchFeed(feed.xmlUrl);
            allEntries.push(...result.entries);
            feedCount++;
          } catch {
            // Skip failed feeds
          }
        }
        setFeedInfo({
          title: `OPML Import (${feedCount} feeds)`,
          url: file.name,
          entryCount: allEntries.length,
        });
        setEntries(allEntries);
        setError(null);
      } catch (err) {
        setError('Invalid OPML file');
      } finally {
        setLoading(false);
      }
    };
    reader.readAsText(file);
  };

  const filteredEntries = useMemo(() => {
    let result = filterByDateRange(entries, RSS_DATE_RANGES[dateRange]);

    if (filter) {
      const lower = filter.toLowerCase();
      result = result.filter(
        (e) =>
          e.title.toLowerCase().includes(lower) ||
          e.url.toLowerCase().includes(lower) ||
          e.author?.toLowerCase().includes(lower),
      );
    }

    // Sort
    switch (sortBy) {
      case 'date':
        result.sort((a, b) => {
          const da = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
          const db = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
          return db - da;
        });
        break;
      case 'title':
        result.sort((a, b) => a.title.localeCompare(b.title));
        break;
    }

    return result;
  }, [entries, filter, dateRange, sortBy]);

  const selectedEntries = filteredEntries.filter((e) => e.selected);
  const enclosureCount = entries.filter((e) => e.isEnclosure).length;

  const toggleEntry = (url: string) => {
    setEntries((prev) =>
      prev.map((e) => (e.url === url ? { ...e, selected: !e.selected } : e)),
    );
  };

  const selectAll = () => setEntries((prev) => prev.map((e) => ({ ...e, selected: !e.isEnclosure })));
  const deselectAll = () => setEntries((prev) => prev.map((e) => ({ ...e, selected: false })));

  const handleImport = () => {
    const urls = selectedEntries.map((e) => e.url);
    onImport(urls);
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-2">
        <Rss className="h-5 w-5 text-orange-500" />
        <h3 className="font-semibold">RSS / Atom Feed Import</h3>
      </div>

      <p className="text-sm text-muted-foreground">
        Paste an RSS/Atom feed URL, or upload an OPML file to import entries.
      </p>

      {/* URL input */}
      <div className="flex gap-2">
        <Input
          placeholder="https://example.com/feed or website URL..."
          value={feedUrl}
          onChange={(e) => setFeedUrl(e.target.value)}
          className="flex-1"
        />
        <Button onClick={handleFetch} disabled={loading || !feedUrl}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Fetch'}
        </Button>
      </div>

      {/* OPML upload */}
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm cursor-pointer hover:text-primary transition-colors">
          <Upload className="h-4 w-4" />
          <span>Import OPML file</span>
          <input
            type="file"
            accept=".opml,.xml"
            onChange={handleOPMLUpload}
            className="hidden"
          />
        </label>
      </div>

      {error && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 p-2 border border-red-200 rounded">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            {error}
          </div>
          {/* Discovered feeds */}
          {discoveredFeeds.length > 0 && (
            <div className="space-y-1">
              {discoveredFeeds.map((url) => (
                <Button
                  key={url}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start text-xs"
                  onClick={() => {
                    setFeedUrl(url);
                    setError(null);
                    setDiscoveredFeeds([]);
                  }}
                >
                  <Rss className="h-3 w-3 mr-2" />
                  {formatUrl(url, 60)}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Feed info */}
      {feedInfo && (
        <div className="p-3 border rounded-md bg-card">
          <div className="font-medium">{feedInfo.title}</div>
          <div className="text-xs text-muted-foreground">
            {feedInfo.entryCount} entries
            {feedInfo.description && ` · ${feedInfo.description.slice(0, 100)}`}
          </div>
        </div>
      )}

      {/* Enclosure warning */}
      {enclosureCount > 0 && (
        <div className="flex items-center gap-2 text-xs text-yellow-600 dark:text-yellow-400 p-2 border border-yellow-200 dark:border-yellow-800 rounded">
          <Headphones className="h-4 w-4" />
          {enclosureCount} podcast enclosure(s) found. Audio files may not be supported by NotebookLM.
        </div>
      )}

      {/* Entry list */}
      {entries.length > 0 && (
        <>
          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Filter entries..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-8 h-9"
              />
            </div>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRange)}
              className="h-9 px-2 border rounded-md text-sm bg-background"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="all">All time</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="h-9 px-2 border rounded-md text-sm bg-background"
            >
              <option value="feed">Feed Order</option>
              <option value="date">Date</option>
              <option value="title">Title</option>
            </select>
            <Button variant="ghost" size="sm" onClick={selectAll}>All</Button>
            <Button variant="ghost" size="sm" onClick={deselectAll}>None</Button>
            <Badge variant="outline">{selectedEntries.length} selected</Badge>
          </div>

          {/* Entry list */}
          <div className="border rounded-md max-h-[400px] overflow-y-auto divide-y">
            {filteredEntries.map((entry) => (
              <div
                key={entry.url}
                className={`flex items-center gap-3 px-3 py-2 hover:bg-muted/50 cursor-pointer transition-colors ${
                  entry.isEnclosure ? 'opacity-60' : ''
                }`}
                onClick={() => toggleEntry(entry.url)}
              >
                <Checkbox checked={entry.selected} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {entry.isEnclosure && <Headphones className="h-3 w-3 inline mr-1" />}
                    {entry.title}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-2">
                    {entry.author && <span>{entry.author}</span>}
                    {entry.publishedAt && (
                      <>
                        <span>&middot;</span>
                        <span>{new Date(entry.publishedAt).toLocaleDateString()}</span>
                      </>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {formatUrl(entry.url, 80)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Button
            onClick={handleImport}
            disabled={selectedEntries.length === 0}
            className="w-full"
          >
            Import {selectedEntries.length} Entries
            <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </>
      )}
    </div>
  );
}
