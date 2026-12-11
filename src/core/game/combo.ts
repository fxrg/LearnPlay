import { GAME_CONFIG } from './config';

export interface ComboResult {
  nextCombo: number;
  xpAwarded: number;
  multiplier: number;
  showBadge: boolean;
  isDoubleXp: boolean;
}

export function evaluateAnswerCombo(
  currentCombo: number,
  isCorrect: boolean,
  isFirstTry: boolean,
): ComboResult {
  if (!isCorrect) {
    return {
      nextCombo: 0,
      xpAwarded: 0,
      multiplier: 1,
      showBadge: false,
      isDoubleXp: false,
    };
  }

  const nextCombo = currentCombo + 1;
  const isDoubleXp = nextCombo >= GAME_CONFIG.COMBO_MULTIPLIER_THRESHOLD;
  const multiplier = isDoubleXp ? GAME_CONFIG.COMBO_XP_MULTIPLIER : 1;
  const baseXp = isFirstTry ? GAME_CONFIG.XP_FIRST_TRY : GAME_CONFIG.XP_RETRY;

  return {
    nextCombo,
    xpAwarded: baseXp * multiplier,
    multiplier,
    showBadge: nextCombo >= GAME_CONFIG.COMBO_SHOW_THRESHOLD,
    isDoubleXp,
  };
}
