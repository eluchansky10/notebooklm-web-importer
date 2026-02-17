import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import type { ExtractedLink, LinkCategory } from '@/lib/types';
import { messages } from '@/lib/messaging';
import { getActiveTab } from '@/services/tab-collector';
import { formatUrl } from '@/lib/utils';
import {
  FileText,
  ArrowRight,
  Search,
  Loader2,
  ExternalLink,
  FolderOpen,
  Film,
  Globe,
  RefreshCw,
} from 'lucide-react';

interface PageLinksImportProps {
  onImport: (urls: string[]) => Promise<void>;
}

const categoryIcons: Record<LinkCategory, React.ReactNode> = {
  internal: <Globe className="h-3 w-3" />,
  external: <ExternalLink className="h-3 w-3" />,
  document: <FolderOpen className="h-3 w-3" />,
  media: <Film className="h-3 w-3" />,
  other: <Globe className="h-3 w-3" />,
};

const categoryColors: Record<LinkCategory, string> = {
  internal: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  external: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  document: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  media: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  other: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
};

export function PageLinksImport({ onImport }: PageLinksImportProps) {
  const [links, setLinks] = useState<ExtractedLink[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<LinkCategory[]>([
    'internal', 'external', 'document', 'other',
  ]);
  const [pageTitle, setPageTitle] = useState('');

  const extractLinks = async () => {
    setLoading(true);
    setError(null);
    try {
      const tab = await getActiveTab();
      if (!tab?.id || !tab.url) {
        setError('No active tab found');
        return;
      }
      setPageTitle(tab.title || tab.url);

      // Inject and extract links
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['/content-scripts/page-links.js'],
      });

      // Small delay to let content script initialize
      await new Promise((r) => setTimeout(r, 500));

      const result = await messages.extractPageLinks(tab.id);
      setLinks(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract links');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    extractLinks();
  }, []);

  const filteredLinks = useMemo(() => {
    let result = links.filter((link) => categoryFilter.includes(link.category));
    if (filter) {
      const lower = filter.toLowerCase();
      result = result.filter(
        (link) =>
          link.url.toLowerCase().includes(lower) ||
          link.text.toLowerCase().includes(lower) ||
          link.domain.toLowerCase().includes(lower),
      );
    }
    return result;
  }, [links, filter, categoryFilter]);

  const selectedLinks = filteredLinks.filter((l) => l.selected);

  const toggleLink = (url: string) => {
    setLinks((prev) =>
      prev.map((link) =>
        link.url === url ? { ...link, selected: !link.selected } : link,
      ),
    );
  };

  const toggleCategory = (cat: LinkCategory) => {
    setCategoryFilter((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const selectAll = () => {
    setLinks((prev) =>
      prev.map((link) =>
        categoryFilter.includes(link.category) ? { ...link, selected: true } : link,
      ),
    );
  };

  const deselectAll = () => {
    setLinks((prev) => prev.map((link) => ({ ...link, selected: false })));
  };

  const handleImport = () => {
    const urls = selectedLinks.map((link) => link.url);
    onImport(urls);
  };

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<LinkCategory, number> = { internal: 0, external: 0, document: 0, media: 0, other: 0 };
    links.forEach((link) => counts[link.category]++);
    return counts;
  }, [links]);

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-2">
        <FileText className="h-5 w-5 text-muted-foreground" />
        <h3 className="font-semibold">Extract Links from Page</h3>
      </div>

      <p className="text-sm text-muted-foreground">
        {pageTitle ? `Extracting from: ${pageTitle}` : 'Extract all links from the current page.'}
      </p>

      {error && (
        <div className="text-sm text-red-600 dark:text-red-400 p-2 border border-red-200 rounded">
          {error}
        </div>
      )}

      {/* Category filters */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(categoryCounts) as LinkCategory[]).map((cat) => (
          <button
            key={cat}
            onClick={() => toggleCategory(cat)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-opacity ${
              categoryColors[cat]
            } ${categoryFilter.includes(cat) ? 'opacity-100' : 'opacity-40'}`}
          >
            {categoryIcons[cat]}
            {cat} ({categoryCounts[cat]})
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter links..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="pl-8 h-9"
          />
        </div>
        <Button variant="outline" size="sm" onClick={extractLinks} disabled={loading}>
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
        </Button>
        <Button variant="ghost" size="sm" onClick={selectAll}>All</Button>
        <Button variant="ghost" size="sm" onClick={deselectAll}>None</Button>
        <Badge variant="outline">{selectedLinks.length} of {links.length}</Badge>
      </div>

      {/* Link List */}
      <div className="border rounded-md max-h-[400px] overflow-y-auto divide-y">
        {loading ? (
          <div className="p-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
            <p className="text-sm text-muted-foreground mt-2">Extracting links...</p>
          </div>
        ) : filteredLinks.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            {links.length === 0 ? 'No links found on this page' : 'No matching links'}
          </div>
        ) : (
          filteredLinks.map((link) => (
            <div
              key={link.url}
              className="flex items-center gap-3 px-3 py-2 hover:bg-muted/50 cursor-pointer transition-colors"
              onClick={() => toggleLink(link.url)}
            >
              <Checkbox checked={link.selected} />
              <span className={`flex-shrink-0 px-1.5 py-0.5 rounded text-xs ${categoryColors[link.category]}`}>
                {link.category}
              </span>
              <div className="flex-1 min-w-0">
                {link.text && (
                  <div className="text-sm truncate">{link.text}</div>
                )}
                <div className="text-xs text-muted-foreground truncate">
                  {formatUrl(link.url, 80)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Button
        onClick={handleImport}
        disabled={selectedLinks.length === 0}
        className="w-full"
      >
        Import {selectedLinks.length} Links
        <ArrowRight className="h-4 w-4 ml-1" />
      </Button>
    </div>
  );
}
