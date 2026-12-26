import { useState, useEffect, useRef } from 'react';
import { Play, Pause, Upload, Trash2, Music, Plus, Disc } from 'lucide-react';
import {
  TrackItem,
  PlaylistItem,
  getAllTracks,
  uploadTrack,
  moveTrackToPlaylist,
  deleteTrack,
  getPlaylists,
  fetchPlaylistsRemote,
  savePlaylistsRemote,
} from '../utils/musicDb';

export function MusicLibrary() {
  const [playlists, setPlaylists] = useState<PlaylistItem[]>(() => getPlaylists());
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>('all');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [isCreatingPlaylist, setIsCreatingPlaylist] = useState(false);

  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    fileName: string;
    percent: number;
    loaded: number;
    total: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    getAllTracks().then(setTracks).catch(() => {});
    fetchPlaylistsRemote()
      .then((remote) => {
        if (remote) {
          setPlaylists(remote);
        } else {
          const local = getPlaylists();
          if (local.length > 0) {
            savePlaylistsRemote(local).catch(() => {});
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    const item: PlaylistItem = {
      id: `pl-${Date.now()}`,
      name: newPlaylistName.trim(),
      createdAt: Date.now(),
    };
    const next = [...playlists, item];
    setPlaylists(next);
    savePlaylistsRemote(next).catch(() => {});
    setSelectedPlaylistId(item.id);
    setNewPlaylistName('');
    setIsCreatingPlaylist(false);
  };

  const handleDeletePlaylist = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = playlists.filter((p) => p.id !== id);
    setPlaylists(next);
    savePlaylistsRemote(next).catch(() => {});
    if (selectedPlaylistId === id) setSelectedPlaylistId('all');
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadError(null);
    setUploadNotice(null);
    setIsUploading(true);

    const pid = selectedPlaylistId === 'all' ? undefined : selectedPlaylistId;
    let successCount = 0;
    const errors: string[] = [];

    for (const file of Array.from(files)) {
      if (file.size > 50 * 1024 * 1024) {
        errors.push(`"${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)} MB) vượt quá giới hạn 50 MB của Supabase Free.`);
        continue;
      }
      try {
        setUploadProgress({
          fileName: file.name,
          percent: 0,
          loaded: 0,
          total: file.size,
        });
        const result = await uploadTrack(file, pid, (percent, loaded, total) => {
          setUploadProgress({ fileName: file.name, percent, loaded, total });
        });
        if (!result) {
          errors.push(`Chưa kết nối được Supabase (kiểm tra biến môi trường VITE_SUPABASE_URL / KEY).`);
        } else {
          successCount++;
        }
      } catch (err) {
        let msg = 'Lỗi không xác định';
        if (err instanceof Error) {
          msg = err.message;
        } else if (err && typeof err === 'object') {
          const e = err as { message?: string; error?: string; details?: string };
          msg = e.message || e.error || e.details || JSON.stringify(err);
        } else if (err) {
          msg = String(err);
        }
        errors.push(`"${file.name}": ${msg}`);
      }
    }

    try {
      const updated = await getAllTracks();
      setTracks(updated);
    } catch {
      // ignore refresh error
    }

    setUploadProgress(null);
    setIsUploading(false);
    e.target.value = '';

    if (successCount > 0) {
      setUploadNotice(`Đã tải lên thành công ${successCount} file!`);
    }
    if (errors.length > 0) {
      setUploadError(errors.join(' | '));
    }
  };

  const handlePlayPause = (track: TrackItem) => {
    if (currentId === track.id && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
      return;
    }

    setAudioUrl(track.url);
    setCurrentId(track.id);
    setIsPlaying(true);
    setTimeout(() => {
      audioRef.current?.play().catch(() => {});
    }, 50);
  };

  const handleMoveTrack = async (trackId: string, nextPlaylistId: string) => {
    const pid = nextPlaylistId === '' ? undefined : nextPlaylistId;
    setUploadError(null);
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, playlistId: pid } : t))
    );
    try {
      await moveTrackToPlaylist(trackId, pid);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setUploadError(`Không di chuyển được bài hát: ${msg}`);
      const updated = await getAllTracks().catch(() => null);
      if (updated) setTracks(updated);
    }
  };

  const handleDelete = async (track: TrackItem) => {
    if (currentId === track.id) {
      audioRef.current?.pause();
      setCurrentId(null);
      setIsPlaying(false);
    }
    await deleteTrack(track);
    setTracks((prev) => prev.filter((t) => t.id !== track.id));
  };

  const visibleTracks =
    selectedPlaylistId === 'all'
      ? tracks
      : tracks.filter((t) => t.playlistId === selectedPlaylistId);

  const formatSize = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  return (
    <div className="space-y-6">
      {/* Playlists (Vinyl Discs) */}
      <section className="bg-[#FBFAF6]/95 border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2DDD2] mb-4">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#1C1A17]">
              Playlists
            </h2>
            <p className="font-label text-[11px] text-[#8F8A80] mt-0.5">
              SELECT A DISC OR CREATE A NEW PLAYLIST
            </p>
          </div>

          {!isCreatingPlaylist && (
            <button
              type="button"
              onClick={() => setIsCreatingPlaylist(true)}
              className="flex items-center gap-1.5 font-label text-[11px] px-3 py-1.5 rounded-[8px] border border-[#E2DDD2] bg-[#F4F1EA] text-[#1C1A17] hover:border-[#B5482E] hover:text-[#B5482E] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>NEW PLAYLIST</span>
            </button>
          )}
        </div>

        {isCreatingPlaylist && (
          <form onSubmit={handleCreatePlaylist} className="flex flex-wrap items-center gap-2 mb-4">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="Playlist name (e.g. Deep Focus, Late Night)..."
              autoFocus
              className="flex-1 min-w-[200px] bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] px-3 py-1.5 font-serif text-sm text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
            />
            <button
              type="submit"
              className="font-label text-[11px] px-3.5 py-1.5 rounded-[8px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] cursor-pointer"
            >
              CREATE DISC
            </button>
            <button
              type="button"
              onClick={() => setIsCreatingPlaylist(false)}
              className="font-label text-[11px] px-2.5 py-1.5 text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
            >
              CANCEL
            </button>
          </form>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {/* All Tracks Disc */}
          <button
            type="button"
            onClick={() => setSelectedPlaylistId('all')}
            className={`p-3.5 rounded-[12px] border text-left transition-all cursor-pointer flex flex-col items-center gap-2.5 ${
              selectedPlaylistId === 'all'
                ? 'bg-[#E9D9D2]/45 border-[#B5482E]'
                : 'bg-[#F4F1EA]/50 border-[#E2DDD2] hover:border-[#8F8A80]'
            }`}
          >
            <div className="relative w-14 h-14 rounded-full bg-[#1C1A17] border-2 border-[#E2DDD2] flex items-center justify-center shadow-sm">
              <div className="absolute inset-2 rounded-full border border-[#8F8A80]/25" />
              <div className="w-5 h-5 rounded-full bg-[#B5482E] flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-[#FBFAF6]" />
              </div>
            </div>
            <div className="text-center w-full">
              <div className="font-serif text-sm font-medium text-[#1C1A17] truncate">
                All Tracks
              </div>
              <div className="font-label text-[10px] text-[#8F8A80]">
                {tracks.length} MP3
              </div>
            </div>
          </button>

          {/* User Created Playlist Discs */}
          {playlists.map((pl) => {
            const count = tracks.filter((t) => t.playlistId === pl.id).length;
            const active = selectedPlaylistId === pl.id;
            return (
              <div
                key={pl.id}
                onClick={() => setSelectedPlaylistId(pl.id)}
                className={`group relative p-3.5 rounded-[12px] border text-left transition-all cursor-pointer flex flex-col items-center gap-2.5 ${
                  active
                    ? 'bg-[#E9D9D2]/45 border-[#B5482E]'
                    : 'bg-[#F4F1EA]/50 border-[#E2DDD2] hover:border-[#8F8A80]'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => handleDeletePlaylist(pl.id, e)}
                  aria-label={`Delete ${pl.name}`}
                  className="opacity-0 group-hover:opacity-100 absolute top-2 right-2 p-1 text-[#8F8A80] hover:text-[#B5482E] transition-opacity cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <div className="relative w-14 h-14 rounded-full bg-[#1C1A17] border-2 border-[#E2DDD2] flex items-center justify-center shadow-sm">
                  <div className="absolute inset-2 rounded-full border border-[#8F8A80]/25" />
                  <div className="w-5 h-5 rounded-full bg-[#4F7A4A] flex items-center justify-center">
                    <Disc className="w-3 h-3 text-[#FBFAF6]" />
                  </div>
                </div>
                <div className="text-center w-full">
                  <div className="font-serif text-sm font-medium text-[#1C1A17] truncate">
                    {pl.name}
                  </div>
                  <div className="font-label text-[10px] text-[#8F8A80]">
                    {count} MP3
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tracks List */}
      <section className="bg-[#FBFAF6]/95 border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2] mb-5">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#1C1A17]">
              {selectedPlaylistId === 'all'
                ? 'All MP3 Tracks'
                : playlists.find((p) => p.id === selectedPlaylistId)?.name ?? 'Playlist'}
            </h2>
            <p className="font-label text-[11px] text-[#8F8A80] mt-0.5">
              {visibleTracks.length} MP3 TRACKS · SYNCED ON SUPABASE
            </p>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,audio/mpeg"
              multiple
              onChange={handleUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 font-label text-[11px] px-3.5 py-2 rounded-[8px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploading ? 'UPLOADING...' : 'UPLOAD MP3'}</span>
            </button>
          </div>
        </div>

        {uploadProgress && (
          <div className="mb-4 px-4 py-3 rounded-[10px] border border-[#E2DDD2] bg-[#F4F1EA]/80">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-serif text-sm text-[#1C1A17] truncate">
                Đang tải: {uploadProgress.fileName}
              </span>
              <span className="font-label text-[11px] font-medium text-[#B5482E] shrink-0">
                {uploadProgress.percent}% · {formatSize(uploadProgress.loaded)} / {formatSize(uploadProgress.total)}
              </span>
            </div>
            <div className="w-full h-2 bg-[#E2DDD2] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#B5482E] rounded-full transition-all duration-150 ease-out"
                style={{ width: `${uploadProgress.percent}%` }}
              />
            </div>
          </div>
        )}

        {uploadError && (
          <div className="mb-4 px-4 py-3 rounded-[10px] border border-[#B5482E]/40 bg-[#E9D9D2]/60 font-serif text-sm text-[#B5482E]">
            Lỗi tải lên: {uploadError}
          </div>
        )}

        {uploadNotice && !uploadError && (
          <div className="mb-4 px-4 py-3 rounded-[10px] border border-[#4F7A4A]/40 bg-[#DDE7DA]/60 font-serif text-sm text-[#4F7A4A]">
            {uploadNotice}
          </div>
        )}

        {audioUrl && (
          <div className="mb-5 p-3 bg-[#F4F1EA]/80 border border-[#E2DDD2] rounded-[10px]">
            <audio
              ref={audioRef}
              src={audioUrl}
              controls
              onEnded={() => setIsPlaying(false)}
              onPause={() => setIsPlaying(false)}
              onPlay={() => setIsPlaying(true)}
              className="w-full h-9"
            />
          </div>
        )}

        {visibleTracks.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-[#E2DDD2] rounded-[10px] bg-[#F4F1EA]/40">
            <Music className="w-8 h-8 text-[#8F8A80] mx-auto mb-2 opacity-70" />
            <p className="font-serif text-base text-[#1C1A17]">No MP3 files in this disc yet</p>
            <p className="font-label text-[11px] text-[#8F8A80] mt-1">
              CLICK "UPLOAD MP3" TO ADD MUSIC
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {visibleTracks.map((track) => {
              const active = currentId === track.id;
              return (
                <div
                  key={track.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-[10px] border transition-colors ${
                    active
                      ? 'bg-[#E9D9D2]/40 border-[#B5482E]/40'
                      : 'bg-[#F4F1EA]/50 border-[#E2DDD2] hover:border-[#8F8A80]/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handlePlayPause(track)}
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        active && isPlaying
                          ? 'bg-[#B5482E] text-[#FBFAF6]'
                          : 'bg-[#FBFAF6] border border-[#E2DDD2] text-[#1C1A17] hover:border-[#B5482E]'
                      }`}
                    >
                      {active && isPlaying ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5 ml-0.5" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <div className="font-serif text-[15px] text-[#1C1A17] truncate">
                        {track.name}
                      </div>
                      <div className="font-label text-[10px] text-[#8F8A80]">
                        {formatSize(track.size)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 bg-[#FBFAF6] border border-[#E2DDD2] rounded-[8px] px-2 py-1 hover:border-[#B5482E]/50 transition-colors">
                      <Disc className="w-3.5 h-3.5 text-[#8F8A80] shrink-0" />
                      <select
                        value={track.playlistId ?? ''}
                        onChange={(e) => handleMoveTrack(track.id, e.target.value)}
                        aria-label={`Move ${track.name} to playlist`}
                        className="font-label text-[10px] bg-transparent text-[#1C1A17] focus:outline-none cursor-pointer max-w-[130px] truncate"
                      >
                        <option value="">All only (no disc)</option>
                        {playlists.map((pl) => (
                          <option key={pl.id} value={pl.id}>
                            {pl.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(track)}
                      aria-label={`Delete ${track.name}`}
                      className="p-1.5 text-[#8F8A80] hover:text-[#B5482E] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
