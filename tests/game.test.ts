import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '@/core/game/config';
import { evaluateAnswerCombo } from '@/core/game/combo';
import { deductHeart, regenerateHearts } from '@/core/game/hearts';
import { updateLeitnerReview } from '@/core/game/review';
import { updateDailyStreak } from '@/core/game/streak';
import { mergeUserProgress } from '@/services/sync';
import type { UserProgress } from '@/types/progress';

describe('Game rules', () => {
  it('regenerates +1 heart every 1 minute up to max 5', () => {
    const start = 1_000_000;
    const lost = deductHeart({ hearts: 5, heartsUpdatedAt: start }, start);
    expect(lost.hearts).toBe(4);

    const after45s = regenerateHearts(lost, start + 45_000);
    expect(after45s.hearts).toBe(4);

    const after1m = regenerateHearts(lost, start + GAME_CONFIG.HEART_REGEN_INTERVAL_MS);
    expect(after1m.hearts).toBe(5);
  });

  it('applies combo badge at 3 and 2x XP multiplier at 5, resetting on wrong answer', () => {
    const c3 = evaluateAnswerCombo(2, true, true);
    expect(c3.showBadge).toBe(true);
    expect(c3.isDoubleXp).toBe(false);
    expect(c3.xpAwarded).toBe(GAME_CONFIG.XP_FIRST_TRY);

    const c5 = evaluateAnswerCombo(4, true, true);
    expect(c5.isDoubleXp).toBe(true);
    expect(c5.xpAwarded).toBe(GAME_CONFIG.XP_FIRST_TRY * 2);

    const retry5 = evaluateAnswerCombo(4, true, false);
    expect(retry5.xpAwarded).toBe(GAME_CONFIG.XP_RETRY * 2);

    const wrong = evaluateAnswerCombo(6, false, true);
    expect(wrong.nextCombo).toBe(0);
    expect(wrong.xpAwarded).toBe(0);
  });

  it('tracks daily streaks across calendar days', () => {
    expect(updateDailyStreak(0, '', '2026-05-01')).toEqual({
      dailyStreak: 1,
      lastActiveDate: '2026-05-01',
    });
    expect(updateDailyStreak(1, '2026-05-01', '2026-05-02')).toEqual({
      dailyStreak: 2,
      lastActiveDate: '2026-05-02',
    });
    expect(updateDailyStreak(4, '2026-05-01', '2026-05-04')).toEqual({
      dailyStreak: 1,
      lastActiveDate: '2026-05-04',
    });
  });

  it('advances Leitner box on correct and resets to box 1 on wrong', () => {
    const now = 1_700_000_000_000;
    const b2 = updateLeitnerReview({ box: 1, dueAt: now }, true, now);
    expect(b2.box).toBe(2);

    const reset = updateLeitnerReview(b2, false, now);
    expect(reset.box).toBe(1);
  });

  it('merges local and remote UserProgress deterministically', () => {
    const local: UserProgress = {
      xp: 120,
      gems: 60,
      hearts: 4,
      heartsUpdatedAt: 200,
      dailyStreak: 3,
      lastActiveDate: '2026-05-02',
      completedLessons: { l1: 100, l2: 200 },
      review: { q1: { box: 2, dueAt: 500, updatedAt: 100 } },
    };
    const remote: UserProgress = {
      xp: 180,
      gems: 90,
      hearts: 5,
      heartsUpdatedAt: 300,
      dailyStreak: 2,
      lastActiveDate: '2026-05-01',
      completedLessons: { l1: 80, l3: 300 },
      review: { q1: { box: 3, dueAt: 900, updatedAt: 250 } },
    };

    const merged = mergeUserProgress(local, remote);
    expect(merged.xp).toBe(180);
    expect(merged.completedLessons).toEqual({ l1: 80, l2: 200, l3: 300 });
    expect(merged.review.q1?.box).toBe(3);
    expect(merged.gems).toBe(90);
  });
});
