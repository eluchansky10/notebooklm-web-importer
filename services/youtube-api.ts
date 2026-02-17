/**
 * YouTube Data API v3 Client
 *
 * Fetches playlist information and video details.
 * Handles pagination for large playlists.
 */

import type { YouTubeVideo, YouTubePlaylistInfo } from '@/lib/types';
import { YOUTUBE_API_BASE, YOUTUBE_PLAYLIST_REGEX, YOUTUBE_MAX_RESULTS_PER_PAGE } from '@/lib/config';
import { parseISO8601Duration } from '@/lib/utils';

// ── Playlist ID Extraction ──────────────────────────────────────────────────

/** Extract playlist ID from a YouTube URL */
export function extractPlaylistId(url: string): string | null {
  const match = url.match(YOUTUBE_PLAYLIST_REGEX);
  return match?.[1] ?? null;
}

// ── API Calls ───────────────────────────────────────────────────────────────

interface PlaylistItemsResponse {
  nextPageToken?: string;
  pageInfo: { totalResults: number };
  items: Array<{
    snippet: {
      title: string;
      channelTitle: string;
      thumbnails: { default?: { url: string }; medium?: { url: string } };
      publishedAt: string;
      resourceId: { videoId: string };
    };
    status?: { privacyStatus: string };
  }>;
}

interface VideoDetailsResponse {
  items: Array<{
    id: string;
    contentDetails: { duration: string };
  }>;
}

interface PlaylistResponse {
  items: Array<{
    id: string;
    snippet: {
      title: string;
      channelTitle: string;
    };
    contentDetails: {
      itemCount: number;
    };
  }>;
}

/** Fetch playlist metadata */
export async function fetchPlaylistInfo(
  playlistId: string,
  apiKey: string,
): Promise<YouTubePlaylistInfo> {
  const url = `${YOUTUBE_API_BASE}/playlists?part=snippet,contentDetails&id=${playlistId}&key=${apiKey}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`YouTube API error: ${response.status} ${response.statusText}`);
  }

  const data: PlaylistResponse = await response.json();

  if (!data.items?.length) {
    throw new Error('Playlist not found');
  }

  const item = data.items[0];
  return {
    id: item.id,
    title: item.snippet.title,
    channelTitle: item.snippet.channelTitle,
    videoCount: item.contentDetails.itemCount,
  };
}

/** Fetch all videos from a playlist (handles pagination) */
export async function fetchPlaylistVideos(
  playlistId: string,
  apiKey: string,
): Promise<YouTubeVideo[]> {
  const allItems: PlaylistItemsResponse['items'] = [];
  let pageToken: string | undefined;

  // Fetch all pages of playlist items
  do {
    const params = new URLSearchParams({
      part: 'snippet,status',
      playlistId,
      maxResults: String(YOUTUBE_MAX_RESULTS_PER_PAGE),
      key: apiKey,
    });
    if (pageToken) params.set('pageToken', pageToken);

    const url = `${YOUTUBE_API_BASE}/playlistItems?${params}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`YouTube API error: ${response.status} ${response.statusText}`);
    }

    const data: PlaylistItemsResponse = await response.json();
    allItems.push(...data.items);
    pageToken = data.nextPageToken;
  } while (pageToken);

  // Fetch video durations in batches of 50
  const videoIds = allItems.map((item) => item.snippet.resourceId.videoId);
  const durations = await fetchVideoDurations(videoIds, apiKey);

  // Build video list
  return allItems.map((item) => {
    const videoId = item.snippet.resourceId.videoId;
    const isAvailable = item.status?.privacyStatus !== 'private';
    const durationSeconds = durations.get(videoId) ?? 0;

    return {
      id: videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      thumbnailUrl: item.snippet.thumbnails.medium?.url ?? item.snippet.thumbnails.default?.url ?? '',
      duration: formatDuration(durationSeconds),
      durationSeconds,
      publishedAt: item.snippet.publishedAt,
      isAvailable,
      selected: isAvailable,
    };
  });
}

/** Fetch durations for a list of video IDs */
async function fetchVideoDurations(
  videoIds: string[],
  apiKey: string,
): Promise<Map<string, number>> {
  const durations = new Map<string, number>();

  // Process in batches of 50
  for (let i = 0; i < videoIds.length; i += 50) {
    const batch = videoIds.slice(i, i + 50);
    const params = new URLSearchParams({
      part: 'contentDetails',
      id: batch.join(','),
      key: apiKey,
    });

    const url = `${YOUTUBE_API_BASE}/videos?${params}`;
    const response = await fetch(url);

    if (!response.ok) continue;

    const data: VideoDetailsResponse = await response.json();
    for (const item of data.items) {
      durations.set(item.id, parseISO8601Duration(item.contentDetails.duration));
    }
  }

  return durations;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
