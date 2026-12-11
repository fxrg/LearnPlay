export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateKey(dateKey: string): Date | null {
  const parts = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  const [y, m, d] = parts;
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function diffCalendarDays(earlierKey: string, laterKey: string): number {
  const a = parseDateKey(earlierKey);
  const b = parseDateKey(laterKey);
  if (!a || !b) return 999;
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

/**
 * Updates daily streak when completing a lesson on a local calendar day.
 */
export function updateDailyStreak(
  currentStreak: number,
  lastActiveDate: string,
  todayKey: string = toLocalDateKey(),
): { dailyStreak: number; lastActiveDate: string } {
  if (!lastActiveDate) {
    return { dailyStreak: 1, lastActiveDate: todayKey };
  }

  const diff = diffCalendarDays(lastActiveDate, todayKey);
  if (diff <= 0) {
    return { dailyStreak: Math.max(1, currentStreak), lastActiveDate: todayKey };
  }
  if (diff === 1) {
    return { dailyStreak: currentStreak + 1, lastActiveDate: todayKey };
  }
  return { dailyStreak: 1, lastActiveDate: todayKey };
}

/**
 * Checks whether the displayed streak is still alive (active today or yesterday).
 */
export function effectiveDailyStreak(
  currentStreak: number,
  lastActiveDate: string,
  todayKey: string = toLocalDateKey(),
): number {
  if (!lastActiveDate || currentStreak <= 0) return 0;
  const diff = diffCalendarDays(lastActiveDate, todayKey);
  return diff <= 1 ? currentStreak : 0;
}
