import { create } from 'zustand';
import type { User } from 'firebase/auth';
import type { Course, CourseBundle, Lesson, Module, Question } from '@/types/curriculum';
import type {
  AppLanguage,
  LessonResultSummary,
  ReviewItem,
  ThemeMode,
  UserProgress,
} from '@/types/progress';
import { GAME_CONFIG } from '@/core/game/config';
import { deductHeart, regenerateHearts } from '@/core/game/hearts';
import { updateLeitnerReview } from '@/core/game/review';
import { updateDailyStreak } from '@/core/game/streak';
import { createDemoCourseBundle } from '@/core/game/demoDecks';
import { stableHash } from '@/core/parsing/normalize';
import { createInitialProgress, idbStorage } from '@/services/idb';
import {
  mergeUserProgress,
  pullUserProgressFromCloud,
  syncLessonCompletionToCloud,
  syncUserProgressToCloud,
} from '@/services/sync';
import { soundEngine } from '@/services/sound';
import i18n from '@/i18n';

export type AppRoute = 'map' | 'upload' | 'lesson' | 'summary' | 'exam';

export type ExamKind = 'midterm' | 'final';

export interface ActiveExamConfig {
  kind: ExamKind;
  moduleIds: string[];
  durationSeconds: number;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'danger';
}

interface AppState {
  hydrated: boolean;
  route: AppRoute;
  activeLessonId: string | null;
  activeExam: ActiveExamConfig | null;
  lastSummary: LessonResultSummary | null;

  courses: Course[];
  modules: Module[];
  lessons: Lesson[];
  activeCourseId: string | null;

  progress: UserProgress;
  theme: ThemeMode;
  muted: boolean;
  user: User | null;

  courseSwitcherOpen: boolean;
  settingsOpen: boolean;
  toasts: ToastItem[];

  // Actions
  hydrate: () => Promise<void>;
  setRoute: (route: AppRoute) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  toggleMute: () => void;
  setUser: (user: User | null) => Promise<void>;
  setCourseSwitcherOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;

  // Curriculum actions
  setActiveCourse: (courseId: string) => Promise<void>;
  createCourse: (code: string, name: string) => Promise<Course>;
  renameCourse: (courseId: string, code: string, name: string) => Promise<void>;
  importSharedCourse: (bundle: CourseBundle) => Promise<void>;
  deleteCourse: (courseId: string) => Promise<void>;
  addModuleToCourse: (courseId: string, mod: Module, lessons: Lesson[]) => Promise<void>;
  loadDemoCourse: (lang: 'ar' | 'en') => Promise<void>;
  removeQuestionFromLesson: (lessonId: string, questionId: string) => Promise<void>;

  // Lesson & game actions
  startLesson: (lessonId: string) => void;
  startExam: (config: ActiveExamConfig) => void;
  syncHeartsRegen: () => void;
  loseHeart: () => Promise<number>;
  refillHeartsWithGems: () => Promise<boolean>;
  awardPracticeHeart: () => Promise<void>;
  completeLesson: (params: {
    lessonId: string;
    moduleId: string;
    isBoss: boolean;
    xpEarned: number;
    correctFirstTry: number;
    totalQuestions: number;
    maxCombo: number;
    questionOutcomes: Record<string, boolean>;
    lang: AppLanguage;
  }) => Promise<LessonResultSummary>;
}

const THEME_STORAGE_KEY = 'learnplay_theme';
const HEART_LOST_STORAGE_KEY = 'learnplay_last_heart_lost_at';

function saveLastHeartLostAt(ts: number): void {
  try {
    localStorage.setItem(HEART_LOST_STORAGE_KEY, String(ts));
  } catch {
    // ignore
  }
}

function readLastHeartLostAt(): number | null {
  try {
    const raw = localStorage.getItem(HEART_LOST_STORAGE_KEY);
    if (!raw) return null;
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function detectInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function applyDocumentTheme(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#14122A' : '#4B3FD1');
  }
}

const initialTheme = detectInitialTheme();
applyDocumentTheme(initialTheme);

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  route: 'map',
  activeLessonId: null,
  activeExam: null,
  lastSummary: null,

  courses: [],
  modules: [],
  lessons: [],
  activeCourseId: null,

  progress: createInitialProgress(),
  theme: initialTheme,
  muted: soundEngine.isMuted(),
  user: null,

  courseSwitcherOpen: false,
  settingsOpen: false,
  toasts: [],

  hydrate: async () => {
    try {
      const data = await idbStorage.loadAll();
      const storedLostAt = readLastHeartLostAt();
      const baseUpdatedAt =
        storedLostAt !== null
          ? Math.max(data.progress.heartsUpdatedAt, storedLostAt)
          : data.progress.heartsUpdatedAt;
      const regen = regenerateHearts({
        hearts: data.progress.hearts,
        heartsUpdatedAt: baseUpdatedAt,
      });
      const syncedProgress: UserProgress = {
        ...data.progress,
        hearts: regen.hearts,
        heartsUpdatedAt: regen.heartsUpdatedAt,
      };
      if (regen.hearts !== data.progress.hearts) {
        await idbStorage.saveProgress(syncedProgress);
      }

      set({
        courses: data.courses,
        modules: data.modules,
        lessons: data.lessons,
        activeCourseId: data.activeCourseId,
        progress: syncedProgress,
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  setRoute: (route) => set({ route }),

  setTheme: (theme) => {
    applyDocumentTheme(theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
    set({ theme });
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },

  toggleMute: () => {
    const next = !get().muted;
    soundEngine.setMuted(next);
    set({ muted: next });
  },

  setUser: async (user) => {
    set({ user });
    if (user) {
      try {
        const remote = await pullUserProgressFromCloud(user.uid);
        const merged = remote
          ? mergeUserProgress(get().progress, remote)
          : get().progress;
        await idbStorage.saveProgress(merged);
        set({ progress: merged });

        const reviewsByModule: Record<string, Record<string, ReviewItem>> = {};
        for (const lesson of get().lessons) {
          for (const question of lesson.questions) {
            const reviewItem = merged.review[question.id];
            if (!reviewItem) continue;
            const moduleReviews = reviewsByModule[lesson.moduleId] ?? {};
            moduleReviews[question.id] = reviewItem;
            reviewsByModule[lesson.moduleId] = moduleReviews;
          }
        }

        const lang: AppLanguage = i18n.resolvedLanguage?.startsWith('ar') ? 'ar' : 'en';
        await syncUserProgressToCloud(user.uid, merged, reviewsByModule, {
          lang,
          theme: get().theme,
        });
      } catch {
        // Offline or permission error — stay seamlessly on local state
      }
    }
  },

  setCourseSwitcherOpen: (open) => set({ courseSwitcherOpen: open }),
  setSettingsOpen: (open) => set({ settingsOpen: open }),

  pushToast: (message, tone = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, tone }] }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, 4200);
  },

  dismissToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  setActiveCourse: async (courseId) => {
    await idbStorage.saveActiveCourseId(courseId);
    set({ activeCourseId: courseId, courseSwitcherOpen: false, route: 'map' });
  },

  createCourse: async (code, name) => {
    const cleanCode = code.trim().toUpperCase() || 'COURSE';
    const cleanName = name.trim() || cleanCode;
    const course: Course = {
      id: `course_${stableHash(`${cleanCode}|${cleanName}|${Date.now()}`)}`,
      code: cleanCode,
      name: cleanName,
      createdAt: Date.now(),
      moduleIds: [],
    };
    await idbStorage.saveCourseBundle(course, [], []);
    await idbStorage.saveActiveCourseId(course.id);
    set((s) => ({
      courses: [...s.courses, course],
      activeCourseId: course.id,
    }));
    return course;
  },

  renameCourse: async (courseId, code, name) => {
    const target = get().courses.find((c) => c.id === courseId);
    if (!target) return;

    const cleanName = name.trim() || target.name;
    const cleanCode = code.trim().toUpperCase() || target.code;
    const updatedCourse: Course = {
      ...target,
      code: cleanCode,
      name: cleanName,
    };

    const courseModules = get().modules.filter((m) => m.courseId === courseId);
    const modIds = new Set(courseModules.map((m) => m.id));
    const courseLessons = get().lessons.filter((l) => modIds.has(l.moduleId));

    await idbStorage.saveCourseBundle(updatedCourse, courseModules, courseLessons);
    set((s) => ({
      courses: s.courses.map((c) => (c.id === courseId ? updatedCourse : c)),
    }));
  },

  importSharedCourse: async (bundle) => {
    await idbStorage.saveCourseBundle(bundle.course, bundle.modules, bundle.lessons);
    await idbStorage.saveActiveCourseId(bundle.course.id);

    set((s) => {
      const otherCourses = s.courses.filter((c) => c.id !== bundle.course.id);
      const importedModIds = new Set(bundle.modules.map((m) => m.id));
      const otherMods = s.modules.filter((m) => !importedModIds.has(m.id));
      const otherLessons = s.lessons.filter((l) => !importedModIds.has(l.moduleId));

      return {
        courses: [...otherCourses, bundle.course],
        modules: [...otherMods, ...bundle.modules].sort((a, b) => a.order - b.order),
        lessons: [...otherLessons, ...bundle.lessons].sort((a, b) => a.order - b.order),
        activeCourseId: bundle.course.id,
        courseSwitcherOpen: false,
        route: 'map',
      };
    });
  },

  deleteCourse: async (courseId) => {
    await idbStorage.deleteCourse(courseId);
    const remaining = get().courses.filter((c) => c.id !== courseId);
    const nextActive = remaining[0]?.id ?? null;
    await idbStorage.saveActiveCourseId(nextActive);
    set((s) => {
      const removedModIds = new Set(
        s.modules.filter((m) => m.courseId === courseId).map((m) => m.id),
      );
      return {
        courses: remaining,
        modules: s.modules.filter((m) => m.courseId !== courseId),
        lessons: s.lessons.filter((l) => !removedModIds.has(l.moduleId)),
        activeCourseId: nextActive,
      };
    });
  },

  addModuleToCourse: async (courseId, mod, newLessons) => {
    const targetCourse = get().courses.find((c) => c.id === courseId);
    if (!targetCourse) return;

    const updatedCourse: Course = {
      ...targetCourse,
      moduleIds: Array.from(new Set([...targetCourse.moduleIds, mod.id])),
    };

    await idbStorage.saveModuleWithLessons(updatedCourse, mod, newLessons);

    set((s) => ({
      courses: s.courses.map((c) => (c.id === courseId ? updatedCourse : c)),
      modules: [...s.modules.filter((m) => m.id !== mod.id), mod].sort((a, b) => a.order - b.order),
      lessons: [
        ...s.lessons.filter((l) => l.moduleId !== mod.id),
        ...newLessons,
      ].sort((a, b) => a.order - b.order),
      activeCourseId: courseId,
    }));
  },

  loadDemoCourse: async (lang) => {
    const bundle = createDemoCourseBundle(lang);
    await idbStorage.saveCourseBundle(bundle.course, bundle.modules, bundle.lessons);
    await idbStorage.saveActiveCourseId(bundle.course.id);

    set((s) => {
      const otherCourses = s.courses.filter((c) => c.id !== bundle.course.id);
      const demoModIds = new Set(bundle.modules.map((m) => m.id));
      const otherMods = s.modules.filter((m) => !demoModIds.has(m.id));
      const otherLessons = s.lessons.filter((l) => !demoModIds.has(l.moduleId));

      return {
        courses: [...otherCourses, bundle.course],
        modules: [...otherMods, ...bundle.modules],
        lessons: [...otherLessons, ...bundle.lessons],
        activeCourseId: bundle.course.id,
        courseSwitcherOpen: false,
        route: 'map',
      };
    });
  },

  removeQuestionFromLesson: async (lessonId, questionId) => {
    const lesson = get().lessons.find((l) => l.id === lessonId);
    if (!lesson) return;
    const updated: Lesson = {
      ...lesson,
      questions: lesson.questions.filter((q: Question) => q.id !== questionId),
    };
    await idbStorage.saveLesson(updated);
    set((s) => ({
      lessons: s.lessons.map((l) => (l.id === lessonId ? updated : l)),
    }));
  },

  startLesson: (lessonId) => {
    get().syncHeartsRegen();
    set({ activeLessonId: lessonId, route: 'lesson' });
  },

  startExam: (config) => {
    set({ activeExam: config, route: 'exam' });
  },

  syncHeartsRegen: () => {
    const current = get().progress;
    if (current.hearts >= GAME_CONFIG.HEARTS_MAX) return;
    const regen = regenerateHearts({
      hearts: current.hearts,
      heartsUpdatedAt: current.heartsUpdatedAt,
    });
    if (regen.hearts !== current.hearts || regen.heartsUpdatedAt !== current.heartsUpdatedAt) {
      const nextProgress: UserProgress = {
        ...current,
        hearts: regen.hearts,
        heartsUpdatedAt: regen.heartsUpdatedAt,
      };
      saveLastHeartLostAt(regen.heartsUpdatedAt);
      void idbStorage.saveProgress(nextProgress);
      set({ progress: nextProgress });
    }
  },

  loseHeart: async () => {
    const current = get().progress;
    const nextHeartsState = deductHeart({
      hearts: current.hearts,
      heartsUpdatedAt: current.heartsUpdatedAt,
    });
    saveLastHeartLostAt(nextHeartsState.heartsUpdatedAt);
    const nextProgress: UserProgress = {
      ...current,
      hearts: nextHeartsState.hearts,
      heartsUpdatedAt: nextHeartsState.heartsUpdatedAt,
    };
    await idbStorage.saveProgress(nextProgress);
    set({ progress: nextProgress });
    return nextProgress.hearts;
  },

  refillHeartsWithGems: async () => {
    const current = get().progress;
    if (current.gems < GAME_CONFIG.HEART_REFILL_COST_GEMS) return false;
    const nextProgress: UserProgress = {
      ...current,
      gems: current.gems - GAME_CONFIG.HEART_REFILL_COST_GEMS,
      hearts: GAME_CONFIG.HEARTS_MAX,
      heartsUpdatedAt: Date.now(),
    };
    await idbStorage.saveProgress(nextProgress);
    set({ progress: nextProgress });
    return true;
  },

  awardPracticeHeart: async () => {
    const current = get().progress;
    const nextProgress: UserProgress = {
      ...current,
      hearts: Math.min(GAME_CONFIG.HEARTS_MAX, current.hearts + 1),
      heartsUpdatedAt: Date.now(),
    };
    await idbStorage.saveProgress(nextProgress);
    set({ progress: nextProgress });
  },

  completeLesson: async ({
    lessonId,
    moduleId,
    isBoss,
    xpEarned,
    correctFirstTry,
    totalQuestions,
    maxCombo,
    questionOutcomes,
    lang,
  }) => {
    const current = get().progress;
    const now = Date.now();
    const gemsEarned = isBoss ? GAME_CONFIG.GEMS_BOSS_LESSON : GAME_CONFIG.GEMS_STANDARD_LESSON;
    const isNewDailyStreakDay = current.lastActiveDate !== updateDailyStreak(current.dailyStreak, current.lastActiveDate).lastActiveDate;
    const streakUpdate = updateDailyStreak(current.dailyStreak, current.lastActiveDate);

    const nextReview = { ...current.review };
    const moduleReviewItems: UserProgress['review'] = {};
    const mistakeQuestionIds: string[] = [];

    for (const [qId, wasFirstTryCorrect] of Object.entries(questionOutcomes)) {
      const updatedItem = updateLeitnerReview(nextReview[qId], wasFirstTryCorrect, now);
      nextReview[qId] = updatedItem;
      moduleReviewItems[qId] = updatedItem;
      if (!wasFirstTryCorrect) {
        mistakeQuestionIds.push(qId);
      }
    }

    const nextCompleted = {
      ...current.completedLessons,
      [lessonId]: current.completedLessons[lessonId] ?? now,
    };

    const nextProgress: UserProgress = {
      ...current,
      xp: current.xp + xpEarned,
      gems: current.gems + gemsEarned,
      dailyStreak: streakUpdate.dailyStreak,
      lastActiveDate: streakUpdate.lastActiveDate,
      completedLessons: nextCompleted,
      review: nextReview,
    };

    await idbStorage.saveProgress(nextProgress);

    const accuracy =
      totalQuestions > 0 ? Math.round((correctFirstTry / totalQuestions) * 100) : 100;

    const summary: LessonResultSummary = {
      lessonId,
      moduleId,
      isBoss,
      xpEarned,
      gemsEarned,
      correctFirstTry,
      totalQuestions,
      accuracy,
      maxCombo,
      mistakeQuestionIds,
      streakCount: streakUpdate.dailyStreak,
      isNewDailyStreakDay,
    };

    set({ progress: nextProgress, lastSummary: summary, route: 'summary' });

    const user = get().user;
    if (user) {
      void syncLessonCompletionToCloud(user.uid, nextProgress, moduleId, moduleReviewItems, {
        lang,
        theme: get().theme,
      }).catch(() => undefined);
    }

    return summary;
  },
}));
