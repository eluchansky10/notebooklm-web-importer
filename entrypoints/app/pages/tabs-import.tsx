import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useTabs } from '@/hooks/use-tabs';
import { formatUrl } from '@/lib/utils';
import {
  Globe,
  ArrowRight,
  RefreshCw,
  Search,
  Loader2,
} from 'lucide-react';

interface TabsImportProps {
  onImport: (urls: string[]) => Promise<void>;
}

export function TabsImport({ onImport }: TabsImportProps) {
  const [currentWindowOnly, setCurrentWindowOnly] = useState(false);
  const { tabs, loading, refresh, toggleTab, selectAll, deselectAll, selectedUrls, selectedCount } =
    useTabs(currentWindowOnly);
  const [filter, setFilter] = useState('');

  const filteredTabs = filter
    ? tabs.filter(
        (t) =>
          t.url.toLowerCase().includes(filter.toLowerCase()) ||
          t.title.toLowerCase().includes(filter.toLowerCase()),
      )
    : tabs;

  const handleImport = () => {
    onImport(selectedUrls);
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-2">
        <Globe className="h-5 w-5 text-muted-foreground" />
        <h3 className="font-semibold">Import from Browser Tabs</h3>
      </div>

      <p className="text-sm text-muted-foreground">
        Select open browser tabs to import as NotebookLM sources.
      </p>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter tabs..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="pl-8 h-9"
          />
        </div>
        <Button variant="outline" size="sm" onClick={refresh} disabled={loading}>
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={currentWindowOnly}
            onCheckedChange={(checked) => setCurrentWindowOnly(!!checked)}
          />
          Current window only
        </label>
        <div className="flex-1" />
        <Button variant="ghost" size="sm" onClick={selectAll}>
          All
        </Button>
        <Button variant="ghost" size="sm" onClick={deselectAll}>
          None
        </Button>
        <Badge variant="outline">{selectedCount} selected</Badge>
      </div>

      {/* Tab List */}
      <div className="border rounded-md max-h-[400px] overflow-y-auto divide-y">
        {loading ? (
          <div className="p-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
          </div>
        ) : filteredTabs.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            No matching tabs found
          </div>
        ) : (
          filteredTabs.map((tab) => (
            <div
              key={tab.id}
              className="flex items-center gap-3 px-3 py-2 hover:bg-muted/50 cursor-pointer transition-colors"
              onClick={() => toggleTab(tab.id)}
            >
              <Checkbox checked={tab.selected} />
              {tab.favIconUrl && (
                <img
                  src={tab.favIconUrl}
                  alt=""
                  className="h-4 w-4 flex-shrink-0"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{tab.title}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {formatUrl(tab.url, 80)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Button
        onClick={handleImport}
        disabled={selectedCount === 0}
        className="w-full"
      >
        Import {selectedCount} Tabs
        <ArrowRight className="h-4 w-4 ml-1" />
      </Button>
    </div>
  );
}
