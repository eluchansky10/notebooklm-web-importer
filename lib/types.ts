// ── Import Item ──────────────────────────────────────────────────────────────

export type ImportItemStatus =
  | 'pending'
  | 'importing'
  | 'success'
  | 'error'
  | 'skipped';

export interface ImportItem {
  id: string;
  url: string;
  title?: string;
  favicon?: string;
  status: ImportItemStatus;
  error?: string;
  retries: number;
}

// ── Import State Machine ────────────────────────────────────────────────────

export type ImportPhase =
  | 'idle'
  | 'collecting'
  | 'previewing'
  | 'importing'
  | 'complete'
  | 'error';

export interface ImportState {
  phase: ImportPhase;
  items: ImportItem[];
  currentIndex: number;
  totalCount: number;
  successCount: number;
  errorCount: number;
  skippedCount: number;
  startedAt?: number;
  completedAt?: number;
  automationMode: AutomationMode;
}

export type AutomationMode = 'fetch-intercept' | 'dom-automation' | 'none';

export const INITIAL_IMPORT_STATE: ImportState = {
  phase: 'idle',
  items: [],
  currentIndex: 0,
  totalCount: 0,
  successCount: 0,
  errorCount: 0,
  skippedCount: 0,
  automationMode: 'none',
};

// ── Fetch Interception ──────────────────────────────────────────────────────

export interface CapturedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  bodyTemplate: string;
  urlFieldPath: string;
  capturedAt: number;
}

// ── NLM Automation ──────────────────────────────────────────────────────────

export interface SelectorStrategy {
  type: 'css' | 'text' | 'aria' | 'role';
  value: string;
  description: string;
}

export interface NLMElement {
  name: string;
  strategies: SelectorStrategy[];
}

export interface SelfTestResult {
  success: boolean;
  elementsFound: string[];
  elementsMissing: string[];
  timestamp: number;
}

// ── URL Validation ──────────────────────────────────────────────────────────

export interface ValidatedUrl {
  original: string;
  normalized: string;
  valid: boolean;
  error?: string;
  isDuplicate?: boolean;
}

// ── Tab Collection ──────────────────────────────────────────────────────────

export interface CollectedTab {
  id: number;
  url: string;
  title: string;
  favIconUrl?: string;
  windowId: number;
  selected: boolean;
}

// ── Page Link Extraction ────────────────────────────────────────────────────

export type LinkCategory = 'internal' | 'external' | 'document' | 'media' | 'other';

export interface ExtractedLink {
  url: string;
  text: string;
  category: LinkCategory;
  domain: string;
  selected: boolean;
}

// ── YouTube ─────────────────────────────────────────────────────────────────

export interface YouTubeVideo {
  id: string;
  url: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  duration: string;
  durationSeconds: number;
  publishedAt: string;
  isAvailable: boolean;
  selected: boolean;
}

export interface YouTubePlaylistInfo {
  id: string;
  title: string;
  channelTitle: string;
  videoCount: number;
}

// ── RSS / Atom ──────────────────────────────────────────────────────────────

export interface RSSEntry {
  url: string;
  title: string;
  author?: string;
  publishedAt?: string;
  summary?: string;
  isEnclosure?: boolean;
  selected: boolean;
}

export interface RSSFeedInfo {
  title: string;
  url: string;
  description?: string;
  entryCount: number;
}

export interface OPMLFeed {
  title: string;
  xmlUrl: string;
  htmlUrl?: string;
}

// ── Messaging ───────────────────────────────────────────────────────────────

export type MessageType =
  | 'START_IMPORT'
  | 'CANCEL_IMPORT'
  | 'GET_IMPORT_STATE'
  | 'IMPORT_STATE_UPDATE'
  | 'RUN_SELF_TEST'
  | 'SELF_TEST_RESULT'
  | 'INJECT_NLM_SCRIPTS'
  | 'NLM_PRIME_CAPTURED'
  | 'NLM_AUTOMATION_COMMAND'
  | 'NLM_AUTOMATION_RESULT'
  | 'EXTRACT_PAGE_LINKS'
  | 'PAGE_LINKS_RESULT'
  | 'OPEN_FULL_APP';

export interface Message<T = unknown> {
  type: MessageType;
  payload?: T;
}

export interface StartImportPayload {
  items: ImportItem[];
  preferredMode: AutomationMode;
}

export interface NLMAutomationCommand {
  action: 'importUrl' | 'selfTest' | 'checkLogin';
  url?: string;
}

export interface NLMAutomationResult {
  success: boolean;
  error?: string;
}

// ── Storage Keys ────────────────────────────────────────────────────────────

export interface StorageSchema {
  importState: ImportState;
  capturedRequest: CapturedRequest | null;
  youtubeApiKey: string;
  importHistory: ImportHistoryEntry[];
  settings: ExtensionSettings;
}

export interface ImportHistoryEntry {
  id: string;
  timestamp: number;
  totalCount: number;
  successCount: number;
  errorCount: number;
  source: 'links' | 'tabs' | 'page-links' | 'youtube' | 'rss';
}

export interface ExtensionSettings {
  importDelay: number;
  fetchModeDelay: number;
  maxRetries: number;
  retryDelay: number;
  backoffMultiplier: number;
  preferFetchInterception: boolean;
  darkMode: 'system' | 'light' | 'dark';
}
