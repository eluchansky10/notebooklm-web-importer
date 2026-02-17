import React, { useState } from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { messages } from '@/lib/messaging';
import type { SelfTestResult } from '@/lib/types';
import { CheckCircle, XCircle, Loader2, RefreshCw, ExternalLink } from 'lucide-react';

export function NotebookSelector() {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<SelfTestResult | null>(null);

  const runTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await messages.runSelfTest();
      setTestResult(result as SelfTestResult);
    } catch (err) {
      setTestResult({
        success: false,
        elementsFound: [],
        elementsMissing: [err instanceof Error ? err.message : 'Connection failed'],
        timestamp: Date.now(),
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="p-3 border rounded-lg bg-card space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">NotebookLM Connection</span>
          {testResult && (
            <Badge variant={testResult.success ? 'success' : 'destructive'}>
              {testResult.success ? 'Connected' : 'Issues Found'}
            </Badge>
          )}
        </div>
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={runTest}
            disabled={testing}
          >
            {testing ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
            <span className="ml-1">{testing ? 'Testing...' : 'Verify'}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.open('https://notebooklm.google.com', '_blank')}
          >
            <ExternalLink className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Test Results */}
      {testResult && (
        <div className="text-xs space-y-1">
          {testResult.elementsFound.map((el) => (
            <div key={el} className="flex items-center gap-1 text-green-600 dark:text-green-400">
              <CheckCircle className="h-3 w-3" />
              <span>{el}</span>
            </div>
          ))}
          {testResult.elementsMissing.map((el) => (
            <div key={el} className="flex items-center gap-1 text-red-600 dark:text-red-400">
              <XCircle className="h-3 w-3" />
              <span>{el}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
