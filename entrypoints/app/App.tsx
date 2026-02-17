import React from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { NotebookSelector } from '@/components/notebook-selector';
import { ImportProgress } from '@/components/import-progress';
import { ImportReport } from '@/components/import-report';
import { useImport } from '@/hooks/use-import';
import { LinksImport } from './pages/links-import';
import { TabsImport } from './pages/tabs-import';
import { PageLinksImport } from './pages/page-links-import';
import { YouTubeImport } from './pages/youtube-import';
import { RSSImport } from './pages/rss-import';
import { Layers, Link, Globe, FileText, Youtube, Rss } from 'lucide-react';

export default function FullApp() {
  const { state, startImport, cancelImport, resetImport, isImporting, isComplete } = useImport();

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Layers className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-2xl font-bold">NotebookLM Web Importer</h1>
          <p className="text-sm text-muted-foreground">
            Bulk import sources from multiple pathways
          </p>
        </div>
      </div>

      {/* Connection Status */}
      <NotebookSelector />

      <Separator />

      {/* Import Progress (shown during import) */}
      {isImporting && (
        <>
          <ImportProgress state={state} onCancel={cancelImport} />
          <Separator />
        </>
      )}

      {/* Import Report (shown after completion) */}
      {isComplete && (
        <>
          <ImportReport
            state={state}
            onRetryFailed={() => {
              const failedUrls = state.items
                .filter((item) => item.status === 'error')
                .map((item) => item.url);
              if (failedUrls.length > 0) {
                startImport(failedUrls);
              }
            }}
            onDone={resetImport}
          />
          <Separator />
        </>
      )}

      {/* Pathway Tabs */}
      {!isImporting && !isComplete && (
        <Tabs defaultValue="links">
          <TabsList className="w-full grid grid-cols-5">
            <TabsTrigger value="links" className="gap-1">
              <Link className="h-4 w-4" />
              <span className="hidden sm:inline">Links</span>
            </TabsTrigger>
            <TabsTrigger value="tabs" className="gap-1">
              <Globe className="h-4 w-4" />
              <span className="hidden sm:inline">Tabs</span>
            </TabsTrigger>
            <TabsTrigger value="page-links" className="gap-1">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Page</span>
            </TabsTrigger>
            <TabsTrigger value="youtube" className="gap-1">
              <Youtube className="h-4 w-4" />
              <span className="hidden sm:inline">YouTube</span>
            </TabsTrigger>
            <TabsTrigger value="rss" className="gap-1">
              <Rss className="h-4 w-4" />
              <span className="hidden sm:inline">RSS</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="links">
            <LinksImport onImport={startImport} />
          </TabsContent>
          <TabsContent value="tabs">
            <TabsImport onImport={startImport} />
          </TabsContent>
          <TabsContent value="page-links">
            <PageLinksImport onImport={startImport} />
          </TabsContent>
          <TabsContent value="youtube">
            <YouTubeImport onImport={startImport} />
          </TabsContent>
          <TabsContent value="rss">
            <RSSImport onImport={startImport} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
