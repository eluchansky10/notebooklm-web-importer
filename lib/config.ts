import type { ExtensionSettings, NLMElement } from './types';

// ── NLM URL ─────────────────────────────────────────────────────────────────

export const NLM_BASE_URL = 'https://notebooklm.google.com';
export const NLM_URL_PATTERN = 'https://notebooklm.google.com/*';

// ── NLM Selectors (Multi-Strategy) ─────────────────────────────────────────

export const NLM_ELEMENTS: Record<string, NLMElement> = {
  addSourceButton: {
    name: 'Add Source Button',
    strategies: [
      { type: 'css', value: '[aria-label="Add source"]', description: 'aria-label' },
      { type: 'text', value: 'Add source', description: 'button text' },
      { type: 'css', value: 'button.add-source-button', description: 'class' },
      { type: 'role', value: 'button:Add source', description: 'role + name' },
    ],
  },
  websiteLinkOption: {
    name: 'Website/Link Source Type',
    strategies: [
      { type: 'text', value: 'Website', description: 'option text' },
      { type: 'text', value: 'Link', description: 'alt option text' },
      { type: 'css', value: '[data-source-type="website"]', description: 'data attr' },
      { type: 'css', value: '[data-source-type="link"]', description: 'alt data attr' },
    ],
  },
  urlInput: {
    name: 'URL Input Field',
    strategies: [
      { type: 'css', value: 'input[type="url"]', description: 'type=url' },
      { type: 'css', value: 'input[placeholder*="URL"]', description: 'placeholder' },
      { type: 'css', value: 'input[placeholder*="url"]', description: 'placeholder lowercase' },
      { type: 'aria', value: 'URL', description: 'aria-label URL' },
    ],
  },
  submitButton: {
    name: 'Submit/Insert Button',
    strategies: [
      { type: 'text', value: 'Insert', description: 'Insert text' },
      { type: 'text', value: 'Submit', description: 'Submit text' },
      { type: 'text', value: 'Add', description: 'Add text' },
      { type: 'css', value: 'button[type="submit"]', description: 'submit type' },
    ],
  },
  errorMessage: {
    name: 'Error Message',
    strategies: [
      { type: 'css', value: '.error-message', description: 'error class' },
      { type: 'css', value: '[role="alert"]', description: 'alert role' },
      { type: 'css', value: '.mat-error', description: 'Angular material error' },
      { type: 'css', value: 'mat-error', description: 'mat-error element' },
    ],
  },
  dialog: {
    name: 'Add Source Dialog',
    strategies: [
      { type: 'css', value: '[role="dialog"]', description: 'dialog role' },
      { type: 'css', value: 'mat-dialog-container', description: 'Angular dialog' },
      { type: 'css', value: '.cdk-overlay-pane', description: 'CDK overlay' },
    ],
  },
  loginIndicator: {
    name: 'Login Page Indicator',
    strategies: [
      { type: 'css', value: '[data-signin]', description: 'signin data attr' },
      { type: 'text', value: 'Sign in', description: 'sign in text' },
      { type: 'css', value: '#identifierId', description: 'Google login field' },
    ],
  },
};

// ── Timing Constants ────────────────────────────────────────────────────────

export const DELAYS = {
  BETWEEN_IMPORTS_DOM: 1500,
  BETWEEN_IMPORTS_FETCH: 500,
  AFTER_CLICK: 300,
  DIALOG_OPEN_WAIT: 2000,
  DIALOG_CLOSE_WAIT: 5000,
  ELEMENT_POLL_INTERVAL: 200,
  ELEMENT_TIMEOUT: 8000,
  SELF_TEST_TIMEOUT: 10000,
  RETRY_DELAY: 3000,
  BACKOFF_MULTIPLIER: 1.5,
  MAX_RETRIES: 2,
} as const;

// ── Storage Keys ────────────────────────────────────────────────────────────

export const STORAGE_KEYS = {
  IMPORT_STATE: 'importState',
  CAPTURED_REQUEST: 'capturedRequest',
  YOUTUBE_API_KEY: 'youtubeApiKey',
  IMPORT_HISTORY: 'importHistory',
  SETTINGS: 'settings',
} as const;

// ── Default Settings ────────────────────────────────────────────────────────

export const DEFAULT_SETTINGS: ExtensionSettings = {
  importDelay: DELAYS.BETWEEN_IMPORTS_DOM,
  fetchModeDelay: DELAYS.BETWEEN_IMPORTS_FETCH,
  maxRetries: DELAYS.MAX_RETRIES,
  retryDelay: DELAYS.RETRY_DELAY,
  backoffMultiplier: DELAYS.BACKOFF_MULTIPLIER,
  preferFetchInterception: true,
  darkMode: 'system',
};

// ── URL Validation ──────────────────────────────────────────────────────────

export const VALID_PROTOCOLS = ['http:', 'https:'];

export const EXCLUDED_TAB_PATTERNS = [
  /^chrome:\/\//,
  /^chrome-extension:\/\//,
  /^about:/,
  /^edge:\/\//,
  /^brave:\/\//,
  /^devtools:\/\//,
  /^data:/,
  /^blob:/,
  /^file:\/\//,
];

// ── YouTube ─────────────────────────────────────────────────────────────────

export const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
export const YOUTUBE_PLAYLIST_REGEX =
  /(?:youtube\.com\/playlist\?list=|youtube\.com\/watch\?.*list=)([\w-]+)/;
export const YOUTUBE_MAX_RESULTS_PER_PAGE = 50;

// ── RSS ─────────────────────────────────────────────────────────────────────

export const RSS_FEED_DISCOVERY_PATHS = ['/feed', '/rss', '/atom.xml', '/feed.xml', '/rss.xml', '/index.xml'];
export const RSS_DATE_RANGES = {
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  all: Infinity,
} as const;

// ── Page Link Extraction ────────────────────────────────────────────────────

export const DOCUMENT_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv'];
export const MEDIA_EXTENSIONS = ['.mp3', '.mp4', '.wav', '.avi', '.mov', '.webm', '.ogg', '.flac'];
