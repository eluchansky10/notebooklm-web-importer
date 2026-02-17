import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { extractPlaylistId, fetchPlaylistInfo, fetchPlaylistVideos } from '@/services/youtube-api';
import { getYouTubeApiKey, saveYouTubeApiKey } from '@/services/storage';
import type { YouTubeVideo, YouTubePlaylistInfo } from '@/lib/types';
import { formatDuration, formatUrl } from '@/lib/utils';
import {
  Youtube,
  ArrowRight,
  Loader2,
  Search,
  Key,
  AlertCircle,
  Clock,
  SortAsc,
} from 'lucide-react';

interface YouTubeImportProps {
  onImport: (urls: string[]) => Promise<void>;
}

type SortBy = 'playlist' | 'title' | 'duration' | 'date';

export function YouTubeImport({ onImport }: YouTubeImportProps) {
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [apiKeyLoaded, setApiKeyLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playlistInfo, setPlaylistInfo] = useState<YouTubePlaylistInfo | null>(null);
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [filter, setFilter] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('playlist');
  const [minDuration, setMinDuration] = useState(0);
  const [maxDuration, setMaxDuration] = useState(0);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  // Load saved API key
  React.useEffect(() => {
    getYouTubeApiKey().then((key) => {
      if (key) setApiKey(key);
      setApiKeyLoaded(true);
    });
  }, []);

  const handleSaveApiKey = async () => {
    await saveYouTubeApiKey(apiKey);
    setShowApiKeyInput(false);
  };

  const handleFetch = async () => {
    setLoading(true);
    setError(null);
    setPlaylistInfo(null);
    setVideos([]);

    try {
      if (!apiKey) {
        setError('YouTube API key required. Click the key icon to set it.');
        setShowApiKeyInput(true);
        return;
      }

      const playlistId = extractPlaylistId(playlistUrl);
      if (!playlistId) {
        setError('Invalid YouTube playlist URL');
        return;
      }

      const info = await fetchPlaylistInfo(playlistId, apiKey);
      setPlaylistInfo(info);

      const vids = await fetchPlaylistVideos(playlistId, apiKey);
      setVideos(vids);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch playlist');
    } finally {
      setLoading(false);
    }
  };

  const filteredVideos = useMemo(() => {
    let result = [...videos];

    // Filter by search
    if (filter) {
      const lower = filter.toLowerCase();
      result = result.filter(
        (v) =>
          v.title.toLowerCase().includes(lower) ||
          v.channelTitle.toLowerCase().includes(lower),
      );
    }

    // Filter by duration
    if (minDuration > 0) {
      result = result.filter((v) => v.durationSeconds >= minDuration);
    }
    if (maxDuration > 0) {
      result = result.filter((v) => v.durationSeconds <= maxDuration);
    }

    // Sort
    switch (sortBy) {
      case 'title':
        result.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'duration':
        result.sort((a, b) => a.durationSeconds - b.durationSeconds);
        break;
      case 'date':
        result.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
        break;
    }

    return result;
  }, [videos, filter, sortBy, minDuration, maxDuration]);

  const selectedVideos = filteredVideos.filter((v) => v.selected);

  const toggleVideo = (id: string) => {
    setVideos((prev) =>
      prev.map((v) => (v.id === id ? { ...v, selected: !v.selected } : v)),
    );
  };

  const selectAll = () => setVideos((prev) => prev.map((v) => ({ ...v, selected: v.isAvailable })));
  const deselectAll = () => setVideos((prev) => prev.map((v) => ({ ...v, selected: false })));

  const handleImport = () => {
    const urls = selectedVideos.map((v) => v.url);
    onImport(urls);
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-2">
        <Youtube className="h-5 w-5 text-red-500" />
        <h3 className="font-semibold">YouTube Playlist Import</h3>
        <div className="flex-1" />
        <Button variant="ghost" size="sm" onClick={() => setShowApiKeyInput(!showApiKeyInput)}>
          <Key className="h-4 w-4" />
        </Button>
      </div>

      {/* API Key input */}
      {(showApiKeyInput || !apiKey) && apiKeyLoaded && (
        <div className="space-y-2 p-3 border rounded-md bg-muted/50">
          <p className="text-xs text-muted-foreground">
            Enter your YouTube Data API v3 key. Get one from the{' '}
            <a
              href="https://console.cloud.google.com/apis/credentials"
              target="_blank"
              rel="noreferrer"
              className="underline text-primary"
            >
              Google Cloud Console
            </a>
            .
          </p>
          <div className="flex gap-2">
            <Input
              type="password"
              placeholder="YouTube API Key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="flex-1 h-8 text-xs font-mono"
            />
            <Button size="sm" onClick={handleSaveApiKey} className="h-8">
              Save
            </Button>
          </div>
        </div>
      )}

      <p className="text-sm text-muted-foreground">
        Paste a YouTube playlist URL to fetch all videos.
      </p>

      {/* URL input */}
      <div className="flex gap-2">
        <Input
          placeholder="https://youtube.com/playlist?list=..."
          value={playlistUrl}
          onChange={(e) => setPlaylistUrl(e.target.value)}
          className="flex-1"
        />
        <Button onClick={handleFetch} disabled={loading || !playlistUrl}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Fetch'}
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 p-2 border border-red-200 rounded">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Playlist info */}
      {playlistInfo && (
        <div className="p-3 border rounded-md bg-card">
          <div className="font-medium">{playlistInfo.title}</div>
          <div className="text-xs text-muted-foreground">
            {playlistInfo.channelTitle} &middot; {playlistInfo.videoCount} videos
          </div>
        </div>
      )}

      {/* Video list */}
      {videos.length > 0 && (
        <>
          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Filter videos..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-8 h-9"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="h-9 px-2 border rounded-md text-sm bg-background"
            >
              <option value="playlist">Playlist Order</option>
              <option value="title">Title</option>
              <option value="duration">Duration</option>
              <option value="date">Upload Date</option>
            </select>
            <Button variant="ghost" size="sm" onClick={selectAll}>All</Button>
            <Button variant="ghost" size="sm" onClick={deselectAll}>None</Button>
            <Badge variant="outline">{selectedVideos.length} selected</Badge>
          </div>

          {/* Duration filter */}
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Min:</span>
            <Input
              type="number"
              placeholder="0"
              value={minDuration || ''}
              onChange={(e) => setMinDuration(parseInt(e.target.value) || 0)}
              className="w-20 h-7 text-xs"
            />
            <span className="text-xs text-muted-foreground">Max:</span>
            <Input
              type="number"
              placeholder="∞"
              value={maxDuration || ''}
              onChange={(e) => setMaxDuration(parseInt(e.target.value) || 0)}
              className="w-20 h-7 text-xs"
            />
            <span className="text-xs text-muted-foreground">seconds</span>
          </div>

          {/* Video list */}
          <div className="border rounded-md max-h-[400px] overflow-y-auto divide-y">
            {filteredVideos.map((video) => (
              <div
                key={video.id}
                className={`flex items-center gap-3 px-3 py-2 hover:bg-muted/50 cursor-pointer transition-colors ${
                  !video.isAvailable ? 'opacity-50' : ''
                }`}
                onClick={() => toggleVideo(video.id)}
              >
                <Checkbox checked={video.selected} disabled={!video.isAvailable} />
                {video.thumbnailUrl && (
                  <img
                    src={video.thumbnailUrl}
                    alt=""
                    className="h-10 w-14 object-cover rounded flex-shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{video.title}</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-2">
                    <span>{video.channelTitle}</span>
                    <span>&middot;</span>
                    <span>{video.duration}</span>
                  </div>
                </div>
                {!video.isAvailable && (
                  <Badge variant="destructive" className="text-xs">Unavailable</Badge>
                )}
              </div>
            ))}
          </div>

          <Button
            onClick={handleImport}
            disabled={selectedVideos.length === 0}
            className="w-full"
          >
            Import {selectedVideos.length} Videos
            <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </>
      )}
    </div>
  );
}
