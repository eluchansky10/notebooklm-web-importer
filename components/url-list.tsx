import React, { useState, useMemo } from 'react';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { cn, formatUrl } from '@/lib/utils';
import type { ImportItem } from '@/lib/types';
import { CheckCircle, XCircle, Clock, Loader2, Search } from 'lucide-react';

interface UrlListProps {
  items: ImportItem[];
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  selectable?: boolean;
  showStatus?: boolean;
  className?: string;
}

const statusIcons: Record<string, React.ReactNode> = {
  pending: <Clock className="h-4 w-4 text-muted-foreground" />,
  importing: <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />,
  success: <CheckCircle className="h-4 w-4 text-green-500" />,
  error: <XCircle className="h-4 w-4 text-red-500" />,
  skipped: <Clock className="h-4 w-4 text-yellow-500" />,
};

export function UrlList({
  items,
  onToggle,
  onSelectAll,
  onDeselectAll,
  selectable = true,
  showStatus = false,
  className,
}: UrlListProps) {
  const [filter, setFilter] = useState('');

  const filteredItems = useMemo(() => {
    if (!filter) return items;
    const lower = filter.toLowerCase();
    return items.filter(
      (item) =>
        item.url.toLowerCase().includes(lower) ||
        item.title?.toLowerCase().includes(lower),
    );
  }, [items, filter]);

  const selectedCount = items.filter(
    (item) => item.status === 'pending',
  ).length;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {/* Toolbar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter URLs..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="pl-8 h-9"
          />
        </div>
        {selectable && (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={onSelectAll}>
              All
            </Button>
            <Button variant="ghost" size="sm" onClick={onDeselectAll}>
              None
            </Button>
          </div>
        )}
        <Badge variant="outline">{selectedCount} selected</Badge>
      </div>

      {/* List */}
      <div className="border rounded-md max-h-[400px] overflow-y-auto divide-y">
        {filteredItems.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            {items.length === 0 ? 'No URLs added yet' : 'No matching URLs'}
          </div>
        ) : (
          filteredItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 px-3 py-2 hover:bg-muted/50 transition-colors"
            >
              {selectable && !showStatus && (
                <Checkbox
                  checked={item.status === 'pending'}
                  onCheckedChange={() => onToggle(item.id)}
                />
              )}
              {showStatus && (
                <span className="flex-shrink-0">{statusIcons[item.status]}</span>
              )}
              {item.favicon && (
                <img
                  src={item.favicon}
                  alt=""
                  className="h-4 w-4 flex-shrink-0"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              )}
              <div className="flex-1 min-w-0">
                {item.title && (
                  <div className="text-sm font-medium truncate">{item.title}</div>
                )}
                <div className="text-xs text-muted-foreground truncate">
                  {formatUrl(item.url, 80)}
                </div>
              </div>
              {item.error && (
                <Badge variant="destructive" className="text-xs flex-shrink-0">
                  {item.error.slice(0, 30)}
                </Badge>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
