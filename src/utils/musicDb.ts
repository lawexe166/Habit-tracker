import { supabase } from '../lib/supabase';

export interface PlaylistItem {
  id: string;
  name: string;
  createdAt: number;
}

export interface TrackItem {
  id: string;
  name: string;
  size: number;
  addedAt: number;
  playlistId?: string;
  storagePath: string;
  url: string;
}

const PLAYLIST_STORAGE_KEY = 'habit-tracker-playlists-v1';

export function getPlaylists(): PlaylistItem[] {
  try {
    const raw = localStorage.getItem(PLAYLIST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PlaylistItem[]) : [];
  } catch {
    return [];
  }
}

export function savePlaylists(playlists: PlaylistItem[]): void {
  try {
    localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(playlists));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchPlaylistsRemote(): Promise<PlaylistItem[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('tracker_state')
    .select('data')
    .eq('id', 'playlists')
    .maybeSingle();

  if (error || !data?.data || !Array.isArray(data.data)) return null;
  const items = data.data as PlaylistItem[];
  savePlaylists(items);
  return items;
}

export async function savePlaylistsRemote(playlists: PlaylistItem[]): Promise<void> {
  savePlaylists(playlists);
  if (!supabase) return;
  await supabase
    .from('tracker_state')
    .upsert({ id: 'playlists', data: playlists, updated_at: new Date().toISOString() });
}

export async function getAllTracks(): Promise<TrackItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('music_tracks')
    .select('*')
    .order('added_at', { ascending: false });

  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id as string,
    name: row.name as string,
    size: row.size as number,
    addedAt: row.added_at as number,
    playlistId: (row.playlist_id as string) || undefined,
    storagePath: row.storage_path as string,
    url: row.url as string,
  }));
}

export async function uploadTrack(
  file: File,
  playlistId?: string,
  onProgress?: (percent: number, loaded: number, total: number) => void
): Promise<TrackItem | null> {
  if (!supabase) return null;
  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string).replace(/\/+$/, '');
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

  const id = `mp3-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${id}-${safeName}`;

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${supabaseUrl}/storage/v1/object/music/${encodeURIComponent(storagePath)}`);
    xhr.setRequestHeader('apikey', supabaseKey);
    if (supabaseKey.startsWith('eyJ')) {
      xhr.setRequestHeader('Authorization', `Bearer ${supabaseKey}`);
    }
    xhr.setRequestHeader('Content-Type', file.type || 'audio/mpeg');
    xhr.setRequestHeader('x-upsert', 'false');

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        const pct = Math.min(100, Math.round((evt.loaded / evt.total) * 100));
        onProgress(pct, evt.loaded, evt.total);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100, file.size, file.size);
        resolve();
      } else {
        let msg = xhr.statusText || `HTTP ${xhr.status}`;
        try {
          const parsed = JSON.parse(xhr.responseText) as { message?: string; error?: string };
          msg = parsed.message || parsed.error || msg;
        } catch {
          // keep default msg
        }
        reject(new Error(msg));
      }
    };

    xhr.onerror = () => reject(new Error('Lỗi mạng khi tải file lên Supabase.'));
    xhr.send(file);
  });

  const { data: urlData } = supabase.storage.from('music').getPublicUrl(storagePath);
  const url = urlData.publicUrl;

  const track: TrackItem = {
    id,
    name: file.name.replace(/\.mp3$/i, ''),
    size: file.size,
    addedAt: Date.now(),
    playlistId,
    storagePath,
    url,
  };

  const { error: dbError } = await supabase.from('music_tracks').insert({
    id: track.id,
    name: track.name,
    size: track.size,
    added_at: track.addedAt,
    playlist_id: track.playlistId ?? null,
    storage_path: track.storagePath,
    url: track.url,
  });

  if (dbError) {
    throw new Error(`Database (music_tracks): ${dbError.message}${dbError.hint ? ` (${dbError.hint})` : ''}`);
  }
  return track;
}

export async function moveTrackToPlaylist(
  trackId: string,
  playlistId?: string
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('music_tracks')
    .update({ playlist_id: playlistId ?? null })
    .eq('id', trackId);
  if (error) {
    throw new Error(`Database (music_tracks): ${error.message}`);
  }
}

export async function deleteTrack(track: TrackItem): Promise<void> {
  if (!supabase) return;
  await supabase.storage.from('music').remove([track.storagePath]);
  await supabase.from('music_tracks').delete().eq('id', track.id);
}
