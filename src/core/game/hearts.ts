import { GAME_CONFIG } from './config';

export interface HeartsState {
  hearts: number;
  heartsUpdatedAt: number;
}

/**
 * Computes regenerated hearts based on elapsed device time (+1 every 4 hours, max 5).
 */
export function regenerateHearts(state: HeartsState, nowMs: number = Date.now()): HeartsState {
  if (state.hearts >= GAME_CONFIG.HEARTS_MAX) {
    return { hearts: GAME_CONFIG.HEARTS_MAX, heartsUpdatedAt: nowMs };
  }

  const elapsed = Math.max(0, nowMs - state.heartsUpdatedAt);
  const gained = Math.floor(elapsed / GAME_CONFIG.HEART_REGEN_INTERVAL_MS);

  if (gained <= 0) {
    return state;
  }

  const nextHearts = Math.min(GAME_CONFIG.HEARTS_MAX, state.hearts + gained);
  const nextUpdatedAt =
    nextHearts >= GAME_CONFIG.HEARTS_MAX
      ? nowMs
      : state.heartsUpdatedAt + gained * GAME_CONFIG.HEART_REGEN_INTERVAL_MS;

  return {
    hearts: nextHearts,
    heartsUpdatedAt: nextUpdatedAt,
  };
}

export function deductHeart(state: HeartsState, nowMs: number = Date.now()): HeartsState {
  const synced = regenerateHearts(state, nowMs);
  const wasFull = synced.hearts >= GAME_CONFIG.HEARTS_MAX;
  const nextHearts = Math.max(0, synced.hearts - GAME_CONFIG.HEART_LOSS_ON_WRONG);

  return {
    hearts: nextHearts,
    heartsUpdatedAt: wasFull ? nowMs : synced.heartsUpdatedAt,
  };
}

export function msUntilNextHeart(state: HeartsState, nowMs: number = Date.now()): number {
  const synced = regenerateHearts(state, nowMs);
  if (synced.hearts >= GAME_CONFIG.HEARTS_MAX) return 0;
  const elapsed = Math.max(0, nowMs - synced.heartsUpdatedAt);
  return Math.max(0, GAME_CONFIG.HEART_REGEN_INTERVAL_MS - elapsed);
}
