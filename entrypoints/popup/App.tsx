import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { NotebookSelector } from '@/components/notebook-selector';
import { useImport } from '@/hooks/use-import';
import { getActiveTab, countValidTabs } from '@/services/tab-collector';
import { messages } from '@/lib/messaging';
import { uid } from '@/lib/utils';
import {
  Link,
  Layers,
  ExternalLink,
  Plus,
  Loader2,
} from 'lucide-react';

export default function PopupApp() {
  const { state, startImport, cancelImport, isImporting } = useImport();
  const [tabCount, setTabCount] = useState(0);
  const [activeTabUrl, setActiveTabUrl] = useState<string | null>(null);
  const [addingCurrent, setAddingCurrent] = useState(false);

  useEffect(() => {
    countValidTabs().then(setTabCount).catch(() => {});
    getActiveTab().then((tab) => {
      if (tab?.url && !tab.url.startsWith('chrome')) {
        setActiveTabUrl(tab.url);
      }
    });
  }, []);

  const handleAddCurrentTab = async () => {
    if (!activeTabUrl) return;
    setAddingCurrent(true);
    try {
      await startImport([activeTabUrl]);
    } finally {
      setAddingCurrent(false);
    }
  };

  const handleAddAllTabs = async () => {
    const { collectTabs } = await import('@/services/tab-collector');
    const tabs = await collectTabs(false);
    const urls = tabs.map((t) => t.url);
    if (urls.length > 0) {
      await startImport(urls);
    }
  };

  const handleOpenApp = () => {
    messages.openFullApp();
    window.close();
  };

  const processed = state.successCount + state.errorCount + state.skippedCount;
  const percent = state.totalCount > 0 ? Math.round((processed / state.totalCount) * 100) : 0;

  return (
    <div className="p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold flex items-center gap-2">
          <Layers className="h-5 w-5 text-primary" />
          NLM Importer
        </h1>
        <Badge variant="outline" className="text-xs">v1.0</Badge>
      </div>

      <Separator />

      {/* NotebookLM Connection */}
      <NotebookSelector />

      <Separator />

      {/* Import progress (if running) */}
      {isImporting && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1">
              <Loader2 className="h-3 w-3 animate-spin" />
              Importing {processed}/{state.totalCount}
            </span>
            <Button variant="destructive" size="sm" onClick={cancelImport} className="h-6 text-xs">
              Cancel
            </Button>
          </div>
          <Progress value={percent} className="h-1.5" />
        </div>
      )}

      {/* Quick Actions */}
      <div className="space-y-2">
        <Button
          variant="outline"
          className="w-full justify-start gap-2 h-9"
          onClick={handleAddCurrentTab}
          disabled={!activeTabUrl || isImporting || addingCurrent}
        >
          {addingCurrent ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span className="flex-1 text-left">Add Current Tab</span>
        </Button>

        <Button
          variant="outline"
          className="w-full justify-start gap-2 h-9"
          onClick={handleAddAllTabs}
          disabled={tabCount === 0 || isImporting}
        >
          <Layers className="h-4 w-4" />
          <span className="flex-1 text-left">Add All Tabs</span>
          <Badge variant="secondary" className="text-xs">{tabCount}</Badge>
        </Button>

        <Separator />

        <Button
          variant="default"
          className="w-full gap-2"
          onClick={handleOpenApp}
        >
          <ExternalLink className="h-4 w-4" />
          Open Full Importer
        </Button>
      </div>

      {/* Result summary (after import) */}
      {state.phase === 'complete' && (
        <div className="text-xs text-center text-muted-foreground">
          Last import: {state.successCount} success, {state.errorCount} failed
        </div>
      )}
    </div>
  );
}
