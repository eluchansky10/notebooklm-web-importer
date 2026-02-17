import React from 'react';
import { Progress } from './ui/progress';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import type { ImportState } from '@/lib/types';
import { Loader2, CheckCircle, XCircle, Square } from 'lucide-react';

interface ImportProgressProps {
  state: ImportState;
  onCancel: () => void;
}

export function ImportProgress({ state, onCancel }: ImportProgressProps) {
  const { items, currentIndex, totalCount, successCount, errorCount, skippedCount, phase } = state;
  const processed = successCount + errorCount + skippedCount;
  const percent = totalCount > 0 ? Math.round((processed / totalCount) * 100) : 0;
  const currentItem = items[currentIndex];
  const isImporting = phase === 'importing';

  return (
    <div className="space-y-4 p-4 border rounded-lg bg-card">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isImporting && <Loader2 className="h-5 w-5 animate-spin text-blue-500" />}
          <h3 className="font-semibold">
            {isImporting ? 'Importing...' : phase === 'complete' ? 'Import Complete' : 'Import'}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">{processed} / {totalCount}</Badge>
          {isImporting && (
            <Button variant="destructive" size="sm" onClick={onCancel}>
              <Square className="h-3 w-3 mr-1" />
              Cancel
            </Button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <Progress value={percent} className="h-2" />

      {/* Stats */}
      <div className="flex gap-4 text-sm">
        <div className="flex items-center gap-1">
          <CheckCircle className="h-4 w-4 text-green-500" />
          <span>{successCount} success</span>
        </div>
        <div className="flex items-center gap-1">
          <XCircle className="h-4 w-4 text-red-500" />
          <span>{errorCount} failed</span>
        </div>
        {skippedCount > 0 && (
          <div className="text-muted-foreground">{skippedCount} skipped</div>
        )}
      </div>

      {/* Current item */}
      {isImporting && currentItem && (
        <div className="text-xs text-muted-foreground truncate">
          Current: {currentItem.url}
        </div>
      )}

      {/* Mode indicator */}
      <div className="text-xs text-muted-foreground">
        Mode: {state.automationMode === 'fetch-intercept' ? 'Fetch Interception (fast)' : 'DOM Automation'}
      </div>
    </div>
  );
}
