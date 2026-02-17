import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { UrlList } from '@/components/url-list';
import { parseUrlInput, validateUrls } from '@/services/url-validator';
import { uid } from '@/lib/utils';
import type { ImportItem } from '@/lib/types';
import { Link, ArrowRight, AlertCircle } from 'lucide-react';

interface LinksImportProps {
  onImport: (urls: string[]) => Promise<void>;
}

export function LinksImport({ onImport }: LinksImportProps) {
  const [input, setInput] = useState('');
  const [step, setStep] = useState<'input' | 'preview'>('input');

  const validated = useMemo(() => {
    if (!input.trim()) return [];
    const raw = parseUrlInput(input);
    return validateUrls(raw);
  }, [input]);

  const validUrls = validated.filter((v) => v.valid && !v.isDuplicate);
  const invalidCount = validated.filter((v) => !v.valid).length;
  const duplicateCount = validated.filter((v) => v.isDuplicate).length;

  const [items, setItems] = useState<ImportItem[]>([]);

  const handlePreview = () => {
    const importItems: ImportItem[] = validUrls.map((v) => ({
      id: uid(),
      url: v.normalized,
      status: 'pending',
      retries: 0,
    }));
    setItems(importItems);
    setStep('preview');
  };

  const handleImport = () => {
    const urls = items.filter((i) => i.status === 'pending').map((i) => i.url);
    onImport(urls);
  };

  const toggleItem = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'pending' ? 'skipped' : 'pending' }
          : item,
      ),
    );
  };

  if (step === 'preview') {
    return (
      <div className="space-y-4 mt-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Preview ({items.filter((i) => i.status === 'pending').length} URLs)</h3>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setStep('input')}>
              Back
            </Button>
            <Button size="sm" onClick={handleImport}>
              <ArrowRight className="h-4 w-4 mr-1" />
              Import Selected
            </Button>
          </div>
        </div>
        <UrlList
          items={items}
          onToggle={toggleItem}
          onSelectAll={() => setItems((prev) => prev.map((i) => ({ ...i, status: 'pending' })))}
          onDeselectAll={() => setItems((prev) => prev.map((i) => ({ ...i, status: 'skipped' })))}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-2">
        <Link className="h-5 w-5 text-muted-foreground" />
        <h3 className="font-semibold">Paste URLs</h3>
      </div>

      <p className="text-sm text-muted-foreground">
        Enter URLs separated by new lines or commas. They'll be validated before import.
      </p>

      <Textarea
        placeholder={"https://example.com/article-1\nhttps://example.com/article-2\nhttps://example.com/article-3"}
        rows={8}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        className="font-mono text-sm"
      />

      {/* Validation summary */}
      {validated.length > 0 && (
        <div className="flex items-center gap-3 text-sm">
          <Badge variant="success">{validUrls.length} valid</Badge>
          {invalidCount > 0 && (
            <Badge variant="destructive">
              <AlertCircle className="h-3 w-3 mr-1" />
              {invalidCount} invalid
            </Badge>
          )}
          {duplicateCount > 0 && (
            <Badge variant="warning">{duplicateCount} duplicates</Badge>
          )}
        </div>
      )}

      {/* Invalid URLs detail */}
      {invalidCount > 0 && (
        <div className="text-xs space-y-1 text-red-600 dark:text-red-400">
          {validated
            .filter((v) => !v.valid)
            .map((v, i) => (
              <div key={i}>
                <span className="font-mono">{v.original}</span>
                <span className="text-muted-foreground"> — {v.error}</span>
              </div>
            ))}
        </div>
      )}

      <Button
        onClick={handlePreview}
        disabled={validUrls.length === 0}
        className="w-full"
      >
        Preview {validUrls.length} URLs
        <ArrowRight className="h-4 w-4 ml-1" />
      </Button>
    </div>
  );
}
