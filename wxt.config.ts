import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'NotebookLM Web Importer',
    description: 'Bulk import sources into NotebookLM from links, tabs, page links, YouTube playlists, and RSS feeds',
    version: '1.0.0',
    permissions: ['storage', 'activeTab', 'tabs', 'scripting'],
    host_permissions: [
      'https://notebooklm.google.com/*',
      'https://www.googleapis.com/*',
    ],
    icons: {
      '16': 'assets/icons/icon-16.svg',
      '48': 'assets/icons/icon-48.svg',
      '128': 'assets/icons/icon-128.svg',
    },
  },
});
