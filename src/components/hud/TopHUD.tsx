import { useState } from 'react';
import { ChevronDown, Flame, Gem, Heart, Pencil, Share2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { effectiveDailyStreak } from '@/core/game/streak';
import { PressButton } from '@/components/ui/PressButton';
import { Sheet } from '@/components/ui/Sheet';
import { createCourseShareUrl } from '@/services/share';
import { useAppStore } from '@/stores/useAppStore';
import { HeartCountdown } from './HeartCountdown';

export function TopHUD() {
  const { t } = useTranslation();
  const courses = useAppStore((s) => s.courses);
  const modules = useAppStore((s) => s.modules);
  const lessons = useAppStore((s) => s.lessons);
  const activeCourseId = useAppStore((s) => s.activeCourseId);
  const progress = useAppStore((s) => s.progress);
  const setCourseSwitcherOpen = useAppStore((s) => s.setCourseSwitcherOpen);
  const renameCourse = useAppStore((s) => s.renameCourse);
  const pushToast = useAppStore((s) => s.pushToast);

  const [renameOpen, setRenameOpen] = useState(false);
  const [editCode, setEditCode] = useState('');
  const [editName, setEditName] = useState('');

  const activeCourse = courses.find((c) => c.id === activeCourseId) ?? null;
  const streak = effectiveDailyStreak(progress.dailyStreak, progress.lastActiveDate);
  const lowHearts = progress.hearts <= 1;

  const openRename = () => {
    if (!activeCourse) return;
    setEditCode(activeCourse.code);
    setEditName(activeCourse.name);
    setRenameOpen(true);
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;
    await renameCourse(activeCourse.id, editCode, editName);
    setRenameOpen(false);
  };

  const handleQuickShare = async () => {
    if (!activeCourse) return;
    const courseModules = modules.filter((m) => m.courseId === activeCourse.id);
    const modIds = new Set(courseModules.map((m) => m.id));
    const courseLessons = lessons.filter((l) => modIds.has(l.moduleId));

    try {
      const url = await createCourseShareUrl({
        course: activeCourse,
        modules: courseModules,
        lessons: courseLessons,
      });
      await navigator.clipboard.writeText(url);
      pushToast(t('courseSwitcher.shareCopied'), 'success');
    } catch {
      pushToast(t('courseSwitcher.shareFailed'), 'danger');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-bg/95 backdrop-blur-sm border-b-2 border-border pt-[env(safe-area-inset-top)]">
        <div className="max-w-2xl mx-auto h-16 px-3 sm:px-4 flex items-center justify-between gap-2">
          {/* Course selector pill + quick Rename & Share */}
          <div className="flex items-center gap-1 min-w-0 max-w-[56%]">
            <button
              type="button"
              onClick={() => setCourseSwitcherOpen(true)}
              aria-label={t('hud.switchCourse')}
              className="min-h-12 min-w-0 px-3 rounded-xl bg-surface border-2 border-border hover:border-primary/60 flex items-center gap-1.5 text-sm font-extrabold text-text transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
            >
              <span className="truncate" dir="auto">
                {activeCourse ? activeCourse.name || activeCourse.code : t('hud.noCourse')}
              </span>
              <ChevronDown className="w-4 h-4 shrink-0 text-muted" strokeWidth={2.5} />
            </button>

            {activeCourse && (
              <>
                <button
                  type="button"
                  onClick={openRename}
                  aria-label={t('courseSwitcher.renameCourse')}
                  title={t('courseSwitcher.renameCourse')}
                  className="min-w-10 min-h-10 shrink-0 inline-flex items-center justify-center rounded-xl text-muted hover:text-primary hover:bg-surface transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
                >
                  <Pencil className="w-4 h-4" strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  onClick={() => void handleQuickShare()}
                  aria-label={t('courseSwitcher.shareCourse')}
                  title={t('courseSwitcher.shareCourse')}
                  className="min-w-10 min-h-10 shrink-0 inline-flex items-center justify-center rounded-xl text-muted hover:text-primary hover:bg-surface transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
                >
                  <Share2 className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </>
            )}
          </div>

          {/* Stats: Streak, Gems, Hearts */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div
              className="flex items-center gap-1 text-flame-dark dark:text-flame"
              title={t('hud.streak')}
              aria-label={`${t('hud.streak')}: ${streak}`}
            >
              <Flame className="w-5 h-5 fill-flame text-flame-dark" strokeWidth={2.5} />
              <span className="text-sm font-extrabold tabular-nums leading-none">{streak}</span>
            </div>

            <div
              className="flex items-center gap-1 text-primary dark:text-[#A9A2FF]"
              title={t('hud.gems')}
              aria-label={`${t('hud.gems')}: ${progress.gems}`}
            >
              <Gem className="w-5 h-5" strokeWidth={2.5} />
              <span className="text-sm font-extrabold tabular-nums leading-none">
                {progress.gems}
              </span>
            </div>

            <div
              className={`flex items-center gap-1 text-danger ${lowHearts ? 'animate-heart-low' : ''}`}
              title={t('hud.hearts')}
              aria-label={`${t('hud.hearts')}: ${progress.hearts}`}
            >
              <Heart className="w-5 h-5 fill-danger text-danger" strokeWidth={2.5} />
              <span className="text-sm font-extrabold tabular-nums leading-none">
                {progress.hearts}
              </span>
              <HeartCountdown />
            </div>
          </div>
        </div>
      </header>

      <Sheet
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        title={t('courseSwitcher.renameCourse')}
      >
        <form onSubmit={(e) => void handleRenameSubmit(e)} className="space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-extrabold text-muted">
              {t('courseSwitcher.courseCode')}
            </span>
            <input
              type="text"
              value={editCode}
              onChange={(e) => setEditCode(e.target.value)}
              dir="auto"
              className="w-full min-h-12 px-3 rounded-lg bg-surface border-2 border-border text-sm font-bold text-text outline-none focus:border-primary"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-extrabold text-muted">
              {t('courseSwitcher.courseName')}
            </span>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              dir="auto"
              autoFocus
              required
              className="w-full min-h-12 px-3 rounded-lg bg-surface border-2 border-border text-sm font-bold text-text outline-none focus:border-primary"
            />
          </label>
          <PressButton type="submit" variant="primary" fullWidth>
            {t('courseSwitcher.saveName')}
          </PressButton>
        </form>
      </Sheet>
    </>
  );
}
