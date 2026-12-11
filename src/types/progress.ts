export type LeitnerBox = 1 | 2 | 3 | 4 | 5;

export interface ReviewItem {
  box: LeitnerBox;
  dueAt: number;
  updatedAt?: number;
}

export interface UserProgress {
  xp: number;
  gems: number;
  hearts: number;
  heartsUpdatedAt: number;
  dailyStreak: number;
  lastActiveDate: string; // local YYYY-MM-DD
  completedLessons: Record<string, number>; // lessonId -> completedAt
  review: Record<string, ReviewItem>; // questionId -> Leitner state
}

export type ThemeMode = 'light' | 'dark';
export type AppLanguage = 'ar' | 'en';

export interface LessonResultSummary {
  lessonId: string;
  moduleId: string;
  isBoss: boolean;
  xpEarned: number;
  gemsEarned: number;
  correctFirstTry: number;
  totalQuestions: number;
  accuracy: number; // 0..100
  maxCombo: number;
  mistakeQuestionIds: string[];
  streakCount: number;
  isNewDailyStreakDay?: boolean;
}
