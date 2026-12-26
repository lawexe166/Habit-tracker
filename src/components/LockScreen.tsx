import { useState, useEffect } from 'react';
import { Lock, Unlock, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';

const LOCK_HASH_CACHE_KEY = 'habit-tracker-lock-hash-v1';
const UNLOCKED_KEY = 'habit-tracker-unlocked-v1';

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface LockScreenProps {
  onUnlock: () => void;
}

export function clearUnlockedSession() {
  try {
    localStorage.removeItem(UNLOCKED_KEY);
  } catch {
    // ignore
  }
}

export function LockScreen({ onUnlock }: LockScreenProps) {
  const [loading, setLoading] = useState(true);
  const [storedHash, setStoredHash] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkLock() {
      let hash: string | null = null;

      if (supabase) {
        const { data } = await supabase
          .from('tracker_state')
          .select('data')
          .eq('id', 'lock')
          .maybeSingle();

        const remoteHash = (data?.data as { hash?: string } | null)?.hash;
        if (remoteHash) {
          hash = remoteHash;
          try {
            localStorage.setItem(LOCK_HASH_CACHE_KEY, remoteHash);
          } catch {
            // ignore
          }
        }
      }

      if (!hash) {
        try {
          hash = localStorage.getItem(LOCK_HASH_CACHE_KEY);
        } catch {
          hash = null;
        }
      }

      if (!active) return;

      if (hash) {
        try {
          const unlockedHash = localStorage.getItem(UNLOCKED_KEY);
          if (unlockedHash === hash) {
            onUnlock();
            return;
          }
        } catch {
          // ignore
        }
      }

      setStoredHash(hash);
      setLoading(false);
    }

    checkLock().catch(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [onUnlock]);

  const handleCreatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.trim().length < 4) {
      setError('Mật khẩu cần tối thiểu 4 ký tự.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setSaving(true);
    try {
      const hash = await sha256(password);
      if (supabase) {
        await supabase
          .from('tracker_state')
          .upsert({ id: 'lock', data: { hash }, updated_at: new Date().toISOString() });
      }
      try {
        localStorage.setItem(LOCK_HASH_CACHE_KEY, hash);
        localStorage.setItem(UNLOCKED_KEY, hash);
      } catch {
        // ignore
      }
      onUnlock();
    } catch {
      setError('Không lưu được mật khẩu. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!storedHash) return;

    const hash = await sha256(password);
    if (hash === storedHash) {
      try {
        localStorage.setItem(UNLOCKED_KEY, hash);
      } catch {
        // ignore
      }
      onUnlock();
    } else {
      setError('Sai mật khẩu. Vui lòng thử lại.');
      setPassword('');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-[#FBFAF6]/95 backdrop-blur-sm border border-[#E2DDD2] rounded-[14px] px-8 py-6 shadow-[0_4px_16px_rgba(28,26,23,0.06)] text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#1C1A17]">
            habits<span className="text-[#B5482E]">.</span>
          </h1>
          <p className="font-label text-[11px] text-[#8F8A80] mt-2">LOADING...</p>
        </div>
      </div>
    );
  }

  const isSetup = !storedHash;

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#FBFAF6]/95 backdrop-blur-md border border-[#E2DDD2] rounded-[14px] p-7 shadow-[0_8px_28px_rgba(28,26,23,0.08)]">
        <div className="text-center mb-6">
          <div className="w-11 h-11 mx-auto mb-3 rounded-full bg-[#E9D9D2]/70 border border-[#B5482E]/30 flex items-center justify-center text-[#B5482E]">
            {isSetup ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#1C1A17]">
            habits<span className="text-[#B5482E]">.</span>
          </h1>
          <p className="font-label text-[10px] text-[#8F8A80] mt-1.5">
            {isSetup ? 'SET PASSWORD TO PROTECT DATA' : 'ENTER PASSWORD TO UNLOCK'}
          </p>
        </div>

        <form onSubmit={isSetup ? handleCreatePassword : handleUnlock} className="space-y-3.5">
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSetup ? 'Tạo mật khẩu (tối thiểu 4 ký tự)' : 'Nhập mật khẩu...'}
              autoFocus
              className="w-full bg-[#F4F1EA] border border-[#E2DDD2] rounded-[10px] pl-3.5 pr-10 py-2.5 font-serif text-[15px] text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
            />
            <button
              type="button"
              onClick={() => setShowPass((prev) => !prev)}
              aria-label="Toggle password visibility"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {isSetup && (
            <input
              type={showPass ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu để xác nhận"
              className="w-full bg-[#F4F1EA] border border-[#E2DDD2] rounded-[10px] px-3.5 py-2.5 font-serif text-[15px] text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
            />
          )}

          {error && (
            <p className="font-serif text-sm text-[#B5482E] text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full font-label text-[11px] font-medium py-2.5 rounded-[10px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving ? 'SAVING...' : isSetup ? 'LOCK & CONTINUE' : 'UNLOCK'}
          </button>
        </form>
      </div>
    </div>
  );
}
