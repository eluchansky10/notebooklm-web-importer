import React from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { UrlList } from './url-list';
import type { ImportState } from '@/lib/types';
import { CheckCircle, XCircle, RotateCcw } from 'lucide-react';

interface ImportReportProps {
  state: ImportState;
  onRetryFailed: () => void;
  onDone: () => void;
}

export function ImportReport({ state, onRetryFailed, onDone }: ImportReportProps) {
  const { items, successCount, errorCount, skippedCount, totalCount, startedAt, completedAt } = state;
  const failedItems = items.filter((item) => item.status === 'error');
  const duration =
    startedAt && completedAt
      ? Math.round((completedAt - startedAt) / 1000)
      : 0;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="p-4 border rounded-lg bg-card space-y-3">
        <h3 className="font-semibold text-lg">Import Complete</h3>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <span>
              <strong>{successCount}</strong> imported successfully
            </span>
          </div>
          <div className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-red-500" />
            <span>
              <strong>{errorCount}</strong> failed
            </span>
          </div>
        </div>

        <div className="flex gap-3 text-xs text-muted-foreground">
          <span>Total: {totalCount}</span>
          {skippedCount > 0 && <span>Skipped: {skippedCount}</span>}
          {duration > 0 && <span>Duration: {duration}s</span>}
        </div>

        {/* Success rate */}
        <div className="flex items-center gap-2">
          <Badge variant={successCount === totalCount ? 'success' : errorCount > 0 ? 'warning' : 'default'}>
            {totalCount > 0 ? Math.round((successCount / totalCount) * 100) : 0}% success rate
          </Badge>
        </div>
      </div>

      {/* Failed items */}
      {failedItems.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Failed URLs ({failedItems.length})</h4>
            <Button variant="outline" size="sm" onClick={onRetryFailed}>
              <RotateCcw className="h-3 w-3 mr-1" />
              Retry Failed
            </Button>
          </div>
          <UrlList
            items={failedItems}
            onToggle={() => {}}
            onSelectAll={() => {}}
            onDeselectAll={() => {}}
            selectable={false}
            showStatus
          />
        </div>
      )}

      {/* Done button */}
      <Button onClick={onDone} className="w-full">
        Done
      </Button>
    </div>
  );
}
