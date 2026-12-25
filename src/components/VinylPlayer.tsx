import { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react';
import { TrackItem, getAllTracks } from '../utils/musicDb';

interface VinylPlayerProps {
  onOpenMusicTab: () => void;
}

export function VinylPlayer({ onOpenMusicTab }: VinylPlayerProps) {
  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const loadTracks = () => {
    getAllTracks().then(setTracks).catch(() => {});
  };

  useEffect(() => {
    loadTracks();
    const interval = setInterval(loadTracks, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const playTrackAt = (index: number) => {
    if (tracks.length === 0) return;
    const safeIdx = ((index % tracks.length) + tracks.length) % tracks.length;
    const track = tracks[safeIdx];
    setAudioUrl(track.url);
    setCurrentIndex(safeIdx);
    setIsPlaying(true);
    setTimeout(() => {
      audioRef.current?.play().catch(() => {});
    }, 50);
  };

  const handleStartPause = () => {
    if (tracks.length === 0) {
      onOpenMusicTab();
      return;
    }
    if (!audioUrl) {
      playTrackAt(currentIndex);
      return;
    }
    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
    } else {
      audioRef.current?.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const currentTrack = tracks[currentIndex];

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md">
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onEnded={() => playTrackAt(currentIndex + 1)}
          onPause={() => setIsPlaying(false)}
          onPlay={() => setIsPlaying(true)}
        />
      )}

      <div className="bg-[#FBFAF6]/95 backdrop-blur-md border border-[#E2DDD2] rounded-[14px] px-4 py-2.5 shadow-[0_6px_24px_rgba(28,26,23,0.12)] flex items-center justify-between gap-3">
        {/* Spinning Vinyl Disc */}
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`relative w-11 h-11 rounded-full bg-[#1C1A17] border-2 border-[#E2DDD2] shrink-0 flex items-center justify-center shadow-inner ${
              isPlaying ? 'animate-spin' : ''
            }`}
            style={{ animationDuration: '4s' }}
          >
            {/* Vinyl grooves */}
            <div className="absolute inset-1.5 rounded-full border border-[#8F8A80]/25" />
            <div className="absolute inset-3 rounded-full border border-[#8F8A80]/20" />
            {/* Center label */}
            <div className="w-4 h-4 rounded-full bg-[#B5482E] flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-[#FBFAF6]" />
            </div>
          </div>

          <div className="min-w-0">
            <div className="font-serif text-sm font-medium text-[#1C1A17] truncate">
              {currentTrack ? currentTrack.name : 'My Album'}
            </div>
            <div className="font-label text-[10px] text-[#8F8A80] truncate">
              {tracks.length > 0
                ? `${currentIndex + 1} / ${tracks.length} TRACKS`
                : 'UPLOAD MP3 IN MUSIC TAB'}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => playTrackAt(currentIndex - 1)}
            disabled={tracks.length === 0}
            aria-label="Previous track"
            className="p-1.5 rounded-[8px] text-[#8F8A80] hover:text-[#1C1A17] disabled:opacity-40 cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleStartPause}
            className="flex items-center gap-1.5 font-label text-[10px] px-3 py-1.5 rounded-[8px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] transition-colors cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3 h-3" />
                <span>PAUSE</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                <span>START</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => playTrackAt(currentIndex + 1)}
            disabled={tracks.length === 0}
            aria-label="Next track"
            className="p-1.5 rounded-[8px] text-[#8F8A80] hover:text-[#1C1A17] disabled:opacity-40 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
