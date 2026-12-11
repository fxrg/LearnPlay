import type { LeitnerBox, ReviewItem } from '@/types/progress';
import { GAME_CONFIG } from './config';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function updateLeitnerReview(
  existing: ReviewItem | undefined,
  wasCorrect: boolean,
  nowMs: number = Date.now(),
): ReviewItem {
  const currentBox: LeitnerBox = existing?.box ?? 1;
  const nextBox: LeitnerBox = wasCorrect
    ? (Math.min(5, currentBox + 1) as LeitnerBox)
    : 1;

  const days = GAME_CONFIG.LEITNER_INTERVAL_DAYS[nextBox];
  return {
    box: nextBox,
    dueAt: nowMs + days * MS_PER_DAY,
    updatedAt: nowMs,
  };
}

export function getDueReviewIds(
  reviewMap: Record<string, ReviewItem>,
  nowMs: number = Date.now(),
): string[] {
  return Object.entries(reviewMap)
    .filter(([, item]) => item.dueAt <= nowMs)
    .sort(([, a], [, b]) => a.box - b.box || a.dueAt - b.dueAt)
    .map(([id]) => id);
}
