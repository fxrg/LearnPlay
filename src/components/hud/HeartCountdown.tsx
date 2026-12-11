import { useEffect, useState } from 'react';
import { GAME_CONFIG } from '@/core/game/config';
import { msUntilNextHeart } from '@/core/game/hearts';
import { useAppStore } from '@/stores/useAppStore';

export function formatCountdownMs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function HeartCountdown() {
  const hearts = useAppStore((s) => s.progress.hearts);
  const heartsUpdatedAt = useAppStore((s) => s.progress.heartsUpdatedAt);
  const syncHeartsRegen = useAppStore((s) => s.syncHeartsRegen);

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (hearts >= GAME_CONFIG.HEARTS_MAX) return;
    const interval = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current - heartsUpdatedAt >= GAME_CONFIG.HEART_REGEN_INTERVAL_MS) {
        syncHeartsRegen();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hearts, heartsUpdatedAt, syncHeartsRegen]);

  if (hearts >= GAME_CONFIG.HEARTS_MAX) return null;

  const remaining = msUntilNextHeart({ hearts, heartsUpdatedAt }, now);

  return (
    <span
      className="text-[11px] font-extrabold tabular-nums text-danger/90 bg-danger/10 px-1.5 py-0.5 rounded-md leading-none"
      dir="ltr"
    >
      {formatCountdownMs(remaining)}
    </span>
  );
}
