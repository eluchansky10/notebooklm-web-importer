import type { StorageSchema, ImportState, CapturedRequest, ImportHistoryEntry, ExtensionSettings } from '@/lib/types';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from '@/lib/config';
import { INITIAL_IMPORT_STATE } from '@/lib/types';

/** Type-safe getter for chrome.storage.local */
async function get<K extends keyof StorageSchema>(key: K): Promise<StorageSchema[K] | undefined> {
  const result = await chrome.storage.local.get(key);
  return result[key] as StorageSchema[K] | undefined;
}

/** Type-safe setter for chrome.storage.local */
async function set<K extends keyof StorageSchema>(key: K, value: StorageSchema[K]): Promise<void> {
  await chrome.storage.local.set({ [key]: value });
}

// ── Import State ────────────────────────────────────────────────────────────

export async function getImportState(): Promise<ImportState> {
  return (await get(STORAGE_KEYS.IMPORT_STATE as keyof StorageSchema)) as ImportState ?? INITIAL_IMPORT_STATE;
}

export async function saveImportState(state: ImportState): Promise<void> {
  await set(STORAGE_KEYS.IMPORT_STATE as keyof StorageSchema, state as never);
}

export async function clearImportState(): Promise<void> {
  await chrome.storage.local.remove(STORAGE_KEYS.IMPORT_STATE);
}

// ── Captured Request ────────────────────────────────────────────────────────

export async function getCapturedRequest(): Promise<CapturedRequest | null> {
  return (await get(STORAGE_KEYS.CAPTURED_REQUEST as keyof StorageSchema)) as CapturedRequest ?? null;
}

export async function saveCapturedRequest(req: CapturedRequest): Promise<void> {
  await set(STORAGE_KEYS.CAPTURED_REQUEST as keyof StorageSchema, req as never);
}

export async function clearCapturedRequest(): Promise<void> {
  await chrome.storage.local.remove(STORAGE_KEYS.CAPTURED_REQUEST);
}

// ── YouTube API Key ─────────────────────────────────────────────────────────

export async function getYouTubeApiKey(): Promise<string> {
  return (await get(STORAGE_KEYS.YOUTUBE_API_KEY as keyof StorageSchema)) as string ?? '';
}

export async function saveYouTubeApiKey(key: string): Promise<void> {
  await set(STORAGE_KEYS.YOUTUBE_API_KEY as keyof StorageSchema, key as never);
}

// ── Import History ──────────────────────────────────────────────────────────

export async function getImportHistory(): Promise<ImportHistoryEntry[]> {
  return (await get(STORAGE_KEYS.IMPORT_HISTORY as keyof StorageSchema)) as ImportHistoryEntry[] ?? [];
}

export async function addImportHistory(entry: ImportHistoryEntry): Promise<void> {
  const history = await getImportHistory();
  history.unshift(entry);
  // Keep last 50 entries
  if (history.length > 50) history.length = 50;
  await set(STORAGE_KEYS.IMPORT_HISTORY as keyof StorageSchema, history as never);
}

// ── Settings ────────────────────────────────────────────────────────────────

export async function getSettings(): Promise<ExtensionSettings> {
  return (await get(STORAGE_KEYS.SETTINGS as keyof StorageSchema)) as ExtensionSettings ?? DEFAULT_SETTINGS;
}

export async function saveSettings(settings: ExtensionSettings): Promise<void> {
  await set(STORAGE_KEYS.SETTINGS as keyof StorageSchema, settings as never);
}

// ── Utilities ───────────────────────────────────────────────────────────────

/** Listen for changes to a specific storage key */
export function onStorageChange<K extends keyof StorageSchema>(
  key: K,
  callback: (newValue: StorageSchema[K] | undefined) => void,
): () => void {
  const listener = (changes: Record<string, chrome.storage.StorageChange>) => {
    if (key in changes) {
      callback(changes[key].newValue as StorageSchema[K] | undefined);
    }
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}
