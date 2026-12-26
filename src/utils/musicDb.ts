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
  playlistId?: string
): Promise<TrackItem | null> {
  if (!supabase) return null;
  const id = `mp3-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${id}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from('music')
    .upload(storagePath, file, { contentType: file.type || 'audio/mpeg' });

  if (uploadError) throw uploadError;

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

  if (dbError) throw dbError;
  return track;
}

export async function deleteTrack(track: TrackItem): Promise<void> {
  if (!supabase) return;
  await supabase.storage.from('music').remove([track.storagePath]);
  await supabase.from('music_tracks').delete().eq('id', track.id);
}
