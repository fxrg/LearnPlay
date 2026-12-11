import { collection, doc, getDoc, getDocs, writeBatch } from 'firebase/firestore';
import type { AppLanguage, ReviewItem, ThemeMode, UserProgress } from '@/types/progress';
import { getFirebaseDb } from './firebase';

/**
 * Deterministic sync merge rules (AGENTS.md Section 5):
 * - completedLessons: union keeping earliest timestamp
 * - xp: max
 * - review: most recently updated wins per question
 * - gems & hearts: latest write
 */
export function mergeUserProgress(local: UserProgress, remote: UserProgress): UserProgress {
  const completedLessons: Record<string, number> = { ...local.completedLessons };
  for (const [lessonId, remoteTs] of Object.entries(remote.completedLessons)) {
    const localTs = completedLessons[lessonId];
    completedLessons[lessonId] =
      localTs !== undefined ? Math.min(localTs, remoteTs) : remoteTs;
  }

  const review: Record<string, ReviewItem> = { ...local.review };
  for (const [qId, remoteItem] of Object.entries(remote.review)) {
    const localItem = review[qId];
    if (!localItem || (remoteItem.updatedAt ?? 0) >= (localItem.updatedAt ?? 0)) {
      review[qId] = remoteItem;
    }
  }

  const remoteNewer = remote.heartsUpdatedAt >= local.heartsUpdatedAt;

  return {
    xp: Math.max(local.xp, remote.xp),
    gems: remoteNewer ? remote.gems : local.gems,
    hearts: remoteNewer ? remote.hearts : local.hearts,
    heartsUpdatedAt: Math.max(local.heartsUpdatedAt, remote.heartsUpdatedAt),
    dailyStreak: Math.max(local.dailyStreak, remote.dailyStreak),
    lastActiveDate:
      remote.lastActiveDate > local.lastActiveDate
        ? remote.lastActiveDate
        : local.lastActiveDate,
    completedLessons,
    review,
  };
}

/**
 * Batches progress & review writes at lesson end (never per answer).
 */
export async function syncLessonCompletionToCloud(
  uid: string,
  progress: UserProgress,
  moduleId: string,
  moduleReviewItems: Record<string, ReviewItem>,
  prefs: { lang: AppLanguage; theme: ThemeMode },
): Promise<void> {
  await syncUserProgressToCloud(
    uid,
    progress,
    Object.keys(moduleReviewItems).length > 0 ? { [moduleId]: moduleReviewItems } : {},
    prefs,
  );
}

export async function syncUserProgressToCloud(
  uid: string,
  progress: UserProgress,
  reviewsByModule: Record<string, Record<string, ReviewItem>>,
  prefs: { lang: AppLanguage; theme: ThemeMode },
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', uid);

  batch.set(
    userRef,
    {
      xp: progress.xp,
      gems: progress.gems,
      hearts: progress.hearts,
      heartsUpdatedAt: progress.heartsUpdatedAt,
      dailyStreak: progress.dailyStreak,
      lastActiveDate: progress.lastActiveDate,
      completedLessons: progress.completedLessons,
      lang: prefs.lang,
      theme: prefs.theme,
      updatedAt: Date.now(),
    },
    { merge: true },
  );

  for (const [moduleId, items] of Object.entries(reviewsByModule)) {
    if (Object.keys(items).length === 0) continue;
    const reviewRef = doc(db, 'users', uid, 'review', moduleId);
    batch.set(reviewRef, { items, updatedAt: Date.now() }, { merge: true });
  }

  await batch.commit();
}

export async function pullUserProgressFromCloud(uid: string): Promise<UserProgress | null> {
  const db = getFirebaseDb();
  if (!db) return null;

  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const data = snap.data() as Partial<UserProgress>;
  const review: Record<string, ReviewItem> = { ...(data.review ?? {}) };
  const reviewDocs = await getDocs(collection(db, 'users', uid, 'review'));
  for (const reviewDoc of reviewDocs.docs) {
    const items = reviewDoc.data().items as Record<string, ReviewItem> | undefined;
    if (!items) continue;
    for (const [questionId, remoteItem] of Object.entries(items)) {
      const localItem = review[questionId];
      if (!localItem || (remoteItem.updatedAt ?? 0) >= (localItem.updatedAt ?? 0)) {
        review[questionId] = remoteItem;
      }
    }
  }

  return {
    xp: data.xp ?? 0,
    gems: data.gems ?? 50,
    hearts: data.hearts ?? 5,
    heartsUpdatedAt: data.heartsUpdatedAt ?? Date.now(),
    dailyStreak: data.dailyStreak ?? 0,
    lastActiveDate: data.lastActiveDate ?? '',
    completedLessons: data.completedLessons ?? {},
    review,
  };
}
