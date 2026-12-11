/**
 * Single source of truth for all game mechanics constants (AGENTS.md Section 9).
 */
export const GAME_CONFIG = {
  HEARTS_MAX: 5,
  HEART_LOSS_ON_WRONG: 1,
  HEART_REGEN_INTERVAL_MS: 60 * 1000, // 1 heart per minute
  HEART_REFILL_COST_GEMS: 50,
  HEART_PRACTICE_CARDS: 5,

  XP_FIRST_TRY: 10,
  XP_RETRY: 5,

  GEMS_STANDARD_LESSON: 5,
  GEMS_BOSS_LESSON: 20,

  COMBO_SHOW_THRESHOLD: 3,
  COMBO_MULTIPLIER_THRESHOLD: 5,
  COMBO_XP_MULTIPLIER: 2,

  LEITNER_INTERVAL_DAYS: {
    1: 1,
    2: 2,
    3: 4,
    4: 7,
    5: 14,
  },
} as const;
