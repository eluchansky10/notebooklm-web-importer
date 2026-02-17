# NotebookLM Web Importer

A Chrome extension that enables bulk source import into [NotebookLM](https://notebooklm.google.com) through five pathways: Links, Browser Tabs, Page Links, YouTube Playlists, and RSS Feeds.

NotebookLM only supports adding sources one at a time. This extension eliminates that friction.

## Installation

### From source (Developer mode)

1. Clone this repository:
   ```bash
   git clone https://github.com/eluchansky10/notebooklm-web-importer.git
   cd notebooklm-web-importer
   ```

2. Install dependencies and build:
   ```bash
   pnpm install
   pnpm build
   ```

3. Load in Chrome:
   - Navigate to `chrome://extensions`
   - Enable **Developer mode** (top-right toggle)
   - Click **Load unpacked**
   - Select the `.output/chrome-mv3` folder

4. Pin the extension icon in the Chrome toolbar for easy access.

## User Manual

### Quick Start

1. **Open NotebookLM** — Log in at [notebooklm.google.com](https://notebooklm.google.com) and open the notebook you want to add sources to.
2. **Click the extension icon** in the toolbar to open the popup.
3. **Click "Verify"** to run a self-test confirming the extension can interact with NotebookLM.
4. Choose a quick action or click **"Open Full Importer"** for all options.

### Popup (Quick Actions)

The popup provides fast one-click operations:

| Action | Description |
|---|---|
| **Verify** | Runs a non-destructive self-test against NotebookLM to confirm selectors work |
| **Add Current Tab** | Imports the URL of the active browser tab as a source |
| **Add All Tabs** | Imports all valid open browser tabs (excludes chrome://, extensions, etc.) |
| **Open Full Importer** | Opens the full-page app with all five pathways |

A progress bar appears in the popup if an import is running.

### Full Importer — Five Pathways

Click **"Open Full Importer"** to access the full-page app with tabbed navigation.

---

#### 1. Links (Bulk URL Paste)

Paste multiple URLs to import in bulk.

**How to use:**
1. Paste URLs into the text area — one per line, or separated by commas.
2. URLs are validated automatically. Invalid URLs and duplicates are flagged.
3. Click **"Preview"** to review the list.
4. Select/deselect individual URLs as needed.
5. Click **"Import Selected"** to begin.

**Features:**
- Auto-prepends `https://` if no protocol is provided
- Highlights invalid URLs with error reasons
- Detects and flags duplicates
- Search/filter in the preview list

---

#### 2. Browser Tabs

Import URLs from your open browser tabs.

**How to use:**
1. Switch to the **Tabs** tab in the importer.
2. All valid open tabs are listed with favicons and titles.
3. Toggle **"Current window only"** to limit scope.
4. Use the search box to filter tabs by title or URL.
5. Select/deselect tabs, then click **"Import"**.

**Automatic exclusions:** chrome://, chrome-extension://, about:blank, devtools, edge://, brave://, data:, blob:, file:// URLs are excluded.

---

#### 3. Page Links (Extract from Current Page)

Extract all links from any web page and import selected ones.

**How to use:**
1. Navigate to a link-rich page (e.g., a resource list, bibliography, reading list).
2. Open the importer and switch to the **Page** tab.
3. Links are automatically extracted and categorized:
   - **Internal** — same domain as the page
   - **External** — different domain
   - **Document** — links to PDFs, DOCX, XLSX, etc.
   - **Media** — links to audio/video files (deselected by default)
4. Use category toggles to show/hide types.
5. Search/filter by URL, text, or domain.
6. Select your links and click **"Import"**.

**Notes:**
- Fragment-only links (#) and javascript: links are excluded
- Relative URLs are resolved to absolute
- Media links are deselected by default as NotebookLM may not support them

---

#### 4. YouTube Playlists

Import all videos from a YouTube playlist.

**Setup (one-time):**
1. Get a free YouTube Data API v3 key from the [Google Cloud Console](https://console.cloud.google.com/apis/credentials):
   - Create a project (or use an existing one)
   - Enable the **YouTube Data API v3**
   - Create an **API key** under Credentials
2. Click the key icon in the YouTube tab and paste your API key. It's saved locally.

**How to use:**
1. Paste a YouTube playlist URL (e.g., `https://youtube.com/playlist?list=PLxxxxxxx`)
2. Click **"Fetch"** to load all videos (handles playlists with 100+ videos via pagination).
3. Videos display with thumbnails, titles, channel names, and durations.
4. **Filter and sort:**
   - Search by title or channel name
   - Sort by playlist order, title, duration, or upload date
   - Filter by min/max duration (in seconds) — useful for skipping YouTube Shorts
5. Unavailable/private videos are flagged and cannot be selected.
6. Select your videos and click **"Import"**.

---

#### 5. RSS / Atom Feeds

Import article links from RSS or Atom feeds.

**How to use:**
1. Paste a feed URL (RSS 2.0, RSS 1.0, or Atom).
2. Click **"Fetch"** to parse the feed.
3. Entries display with title, author, date, and URL.
4. **Filter and sort:**
   - Date range: Last 7 days, Last 30 days, All time
   - Sort by feed order, date, or title
   - Search by title, URL, or author
5. Select entries and click **"Import"**.

**Feed discovery:** If you paste a website URL instead of a feed URL, the extension will attempt to discover feeds by checking common paths (`/feed`, `/rss`, `/atom.xml`, etc.) and HTML `<link rel="alternate">` tags.

**OPML import:** Click **"Import OPML file"** to upload an OPML file (exported from any feed reader). The extension will fetch entries from all listed feeds.

**Podcast note:** Podcast enclosures (audio files) are detected and flagged with a warning — NotebookLM may not support audio URLs.

---

### How Import Works

The extension uses a **dual automation strategy** to add sources to NotebookLM:

#### Tier 1: Fetch Interception (Faster)

1. The extension injects a fetch interceptor into the NotebookLM page.
2. When you manually add one source (the "priming" step), the interceptor captures the API request.
3. For batch imports, it replays the same request with each new URL substituted — no UI interaction needed.
4. This mode is faster (~500ms between imports vs ~1.5s) and more reliable.

#### Tier 2: DOM Automation (Fallback)

If fetch interception isn't available, the extension falls back to clicking through the NotebookLM UI:
1. Clicks "Add Source"
2. Selects "Website/Link" type
3. Enters the URL (Angular-safe input simulation)
4. Clicks Submit
5. Waits for dialog to close, then proceeds to the next URL

The extension uses multi-strategy selector resolution (CSS, text content, ARIA labels, roles) so it adapts if NLM's UI changes slightly.

### Import Resilience

- **Progress persists** — If the popup or app closes during import, the service worker continues. Reopen to see live progress.
- **Crash recovery** — If the service worker restarts, import resumes from the last checkpoint.
- **NLM tab recovery** — If the NLM tab is closed during import, the extension reopens it and continues.
- **Retries** — Failed URLs are retried up to 2 times with exponential backoff.
- **Cancel anytime** — Click Cancel to stop the import. Remaining URLs are marked as skipped.

### Import Report

After import completes, a report shows:
- Success/failure counts and success rate
- Duration
- Failed URLs with error details
- **"Retry Failed"** button to re-attempt only the failed URLs

---

## Development

### Prerequisites

- Node.js 18+
- pnpm

### Commands

```bash
pnpm install        # Install dependencies
pnpm dev            # Start dev server with hot reload
pnpm build          # Production build
pnpm zip            # Build and create .zip for distribution
pnpm test           # Run tests (Vitest)
```

### Project Structure

```
├── assets/icons/           # Extension icons (SVG)
├── components/
│   ├── ui/                 # shadcn/ui primitives (Button, Input, etc.)
│   ├── url-list.tsx        # Selectable URL list with validation badges
│   ├── import-progress.tsx # Live progress tracker
│   ├── import-report.tsx   # Post-import summary with retry
│   └── notebook-selector.tsx # NLM connection status + self-test
├── entrypoints/
│   ├── background.ts       # Service worker — message router + import orchestration
│   ├── popup/               # Compact popup for quick actions
│   ├── app.html + app/      # Full-page app with all 5 pathways
│   ├── notebooklm.content.ts # Content script for NLM automation
│   └── page-links.content.ts # Content script for page link extraction
├── hooks/                   # React hooks (useImport, useTabs, useStorage)
├── lib/                     # Types, config, utilities, messaging
└── services/                # Core business logic
    ├── import-engine.ts     # Batch orchestrator state machine
    ├── notebooklm-automation.ts    # DOM automation (Tier 2)
    ├── notebooklm-fetch-interceptor.ts # Fetch interception (Tier 1)
    ├── notebooklm-bridge.ts # NLM tab management
    ├── url-validator.ts     # URL validation + normalization
    ├── tab-collector.ts     # Browser tab enumeration
    ├── page-link-extractor.ts # DOM link extraction
    ├── youtube-api.ts       # YouTube Data API v3 client
    ├── rss-parser.ts        # RSS/Atom/OPML parsing
    └── storage.ts           # chrome.storage wrappers
```

### Tech Stack

- **WXT** — Web Extension Toolkit (MV3, Vite-based, auto-manifest)
- **React 18** + **Tailwind CSS** + **shadcn/ui**
- **TypeScript** — strict mode throughout

---

## Permissions

| Permission | Why |
|---|---|
| `storage` | Save settings, import state, history, API keys |
| `activeTab` | Read current tab for quick import and page link extraction |
| `tabs` | List all open tabs for the Tabs pathway |
| `scripting` | Inject content scripts into NLM and active pages |
| `notebooklm.google.com` | Automate the NotebookLM UI |
| `googleapis.com` | YouTube Data API v3 calls |

## Troubleshooting

| Issue | Solution |
|---|---|
| Self-test fails | Make sure you're logged in to NotebookLM and have a notebook open |
| "Add Source button not found" | NLM may have updated its UI. Open an issue. |
| YouTube fetch fails | Check your API key is valid and the YouTube Data API v3 is enabled |
| RSS fetch fails | Ensure the URL is a direct feed URL (not a website). Try feed discovery. |
| Import stops unexpectedly | Reopen the extension — it will resume from the last checkpoint |
| Extension doesn't appear | Check `chrome://extensions` — ensure Developer mode is on and the extension is enabled |

## License

MIT
