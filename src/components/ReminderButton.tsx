import { useState, useEffect } from 'react';
import { Bell, BellOff } from 'lucide-react';

const REMINDER_KEY = 'habit-tracker-reminder-v1';

interface ReminderConfig {
  enabled: boolean;
  time: string; // HH:MM
  lastFiredDate?: string;
}

function loadReminder(): ReminderConfig {
  try {
    const raw = localStorage.getItem(REMINDER_KEY);
    if (raw) return JSON.parse(raw) as ReminderConfig;
  } catch {
    // ignore
  }
  return { enabled: false, time: '20:00' };
}

export function ReminderButton() {
  const [config, setConfig] = useState<ReminderConfig>(loadReminder);

  useEffect(() => {
    try {
      localStorage.setItem(REMINDER_KEY, JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  useEffect(() => {
    if (!config.enabled || typeof Notification === 'undefined') return;

    const checkReminder = () => {
      if (Notification.permission !== 'granted') return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

      if (hhmm === config.time && config.lastFiredDate !== today) {
        new Notification('habits.', {
          body: 'Time to check in your daily habits!',
          icon: '/icon.svg',
        });
        setConfig((prev) => ({ ...prev, lastFiredDate: today }));
      }
    };

    const timer = setInterval(checkReminder, 20000);
    return () => clearInterval(timer);
  }, [config]);

  const handleToggle = async () => {
    if (typeof Notification === 'undefined') {
      alert('Trình duyệt này không hỗ trợ thông báo.');
      return;
    }

    if (config.enabled) {
      setConfig((prev) => ({ ...prev, enabled: false }));
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setConfig((prev) => ({ ...prev, enabled: true }));
      new Notification('habits.', {
        body: `Đã bật nhắc nhở hằng ngày lúc ${config.time}!`,
        icon: '/icon.svg',
      });
    } else {
      alert('Bạn cần cho phép quyền Thông báo (Notifications) trên trình duyệt.');
    }
  };

  return (
    <div className="inline-flex items-center gap-2 bg-[#FBFAF6]/90 backdrop-blur-sm border border-[#E2DDD2] rounded-[10px] px-3 py-1.5 shadow-[0_1px_3px_rgba(28,26,23,0.04)]">
      <button
        type="button"
        onClick={handleToggle}
        className={`flex items-center gap-1.5 font-label text-[10px] cursor-pointer transition-colors ${
          config.enabled ? 'text-[#4F7A4A] font-medium' : 'text-[#8F8A80] hover:text-[#1C1A17]'
        }`}
      >
        {config.enabled ? (
          <Bell className="w-3.5 h-3.5" />
        ) : (
          <BellOff className="w-3.5 h-3.5" />
        )}
        <span>{config.enabled ? 'REMINDER ON' : 'REMIND ME'}</span>
      </button>

      <input
        type="time"
        value={config.time}
        onChange={(e) => setConfig((prev) => ({ ...prev, time: e.target.value }))}
        className="font-label text-[10px] bg-[#F4F1EA] border border-[#E2DDD2] rounded-[6px] px-1.5 py-0.5 text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
      />
    </div>
  );
}
