import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Course, Lesson, Module } from '@/types/curriculum';
import type { UserProgress } from '@/types/progress';
import { GAME_CONFIG } from '@/core/game/config';

interface LearnPlayDB extends DBSchema {
  courses: {
    key: string;
    value: Course;
  };
  modules: {
    key: string;
    value: Module;
    indexes: { 'by-course': string };
  };
  lessons: {
    key: string;
    value: Lesson;
    indexes: { 'by-module': string };
  };
  meta: {
    key: string;
    value: unknown;
  };
}

const DB_NAME = 'learnplay-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<LearnPlayDB>> | null = null;

function getDb(): Promise<IDBPDatabase<LearnPlayDB>> {
  if (!dbPromise) {
    dbPromise = openDB<LearnPlayDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('courses')) {
          db.createObjectStore('courses', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('modules')) {
          const modStore = db.createObjectStore('modules', { keyPath: 'id' });
          modStore.createIndex('by-course', 'courseId');
        }
        if (!db.objectStoreNames.contains('lessons')) {
          const lesStore = db.createObjectStore('lessons', { keyPath: 'id' });
          lesStore.createIndex('by-module', 'moduleId');
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      },
    });
  }
  return dbPromise;
}

export function createInitialProgress(nowMs: number = Date.now()): UserProgress {
  return {
    xp: 0,
    gems: 50,
    hearts: GAME_CONFIG.HEARTS_MAX,
    heartsUpdatedAt: nowMs,
    dailyStreak: 0,
    lastActiveDate: '',
    completedLessons: {},
    review: {},
  };
}

export const idbStorage = {
  async loadAll(): Promise<{
    courses: Course[];
    modules: Module[];
    lessons: Lesson[];
    progress: UserProgress;
    activeCourseId: string | null;
  }> {
    const db = await getDb();
    const [courses, modules, lessons, savedProgress, activeCourseId] = await Promise.all([
      db.getAll('courses'),
      db.getAll('modules'),
      db.getAll('lessons'),
      db.get('meta', 'progress') as Promise<UserProgress | undefined>,
      db.get('meta', 'activeCourseId') as Promise<string | undefined>,
    ]);

    return {
      courses: courses.sort((a, b) => a.createdAt - b.createdAt),
      modules: modules.sort((a, b) => a.order - b.order),
      lessons: lessons.sort((a, b) => a.order - b.order),
      progress: savedProgress ?? createInitialProgress(),
      activeCourseId: activeCourseId ?? courses[0]?.id ?? null,
    };
  },

  async saveCourseBundle(course: Course, modules: Module[], lessons: Lesson[]): Promise<void> {
    const db = await getDb();
    const tx = db.transaction(['courses', 'modules', 'lessons'], 'readwrite');
    await tx.objectStore('courses').put(course);
    for (const mod of modules) {
      await tx.objectStore('modules').put(mod);
    }
    for (const les of lessons) {
      await tx.objectStore('lessons').put(les);
    }
    await tx.done;
  },

  async saveModuleWithLessons(course: Course, mod: Module, lessons: Lesson[]): Promise<void> {
    const db = await getDb();
    const tx = db.transaction(['courses', 'modules', 'lessons'], 'readwrite');
    await tx.objectStore('courses').put(course);
    await tx.objectStore('modules').put(mod);
    for (const les of lessons) {
      await tx.objectStore('lessons').put(les);
    }
    await tx.done;
  },

  async saveLesson(lesson: Lesson): Promise<void> {
    const db = await getDb();
    await db.put('lessons', lesson);
  },

  async deleteCourse(courseId: string): Promise<void> {
    const db = await getDb();
    const modules = await db.getAllFromIndex('modules', 'by-course', courseId);
    const tx = db.transaction(['courses', 'modules', 'lessons'], 'readwrite');
    await tx.objectStore('courses').delete(courseId);
    for (const mod of modules) {
      await tx.objectStore('modules').delete(mod.id);
      const lessons = await tx.objectStore('lessons').index('by-module').getAllKeys(mod.id);
      for (const lessonId of lessons) {
        await tx.objectStore('lessons').delete(lessonId);
      }
    }
    await tx.done;
  },

  async saveProgress(progress: UserProgress): Promise<void> {
    const db = await getDb();
    await db.put('meta', progress, 'progress');
  },

  async saveActiveCourseId(courseId: string | null): Promise<void> {
    const db = await getDb();
    await db.put('meta', courseId, 'activeCourseId');
  },
};
