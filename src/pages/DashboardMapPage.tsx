import { useState } from 'react';
import { Clock, GraduationCap, Plus, Sparkles, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BookmarkMascot } from '@/components/mascot/BookmarkMascot';
import { BossCard } from '@/components/map/BossCard';
import { LessonCard, type LessonCardStatus } from '@/components/map/LessonCard';
import { ModuleHeader } from '@/components/map/ModuleHeader';
import { PressButton } from '@/components/ui/PressButton';
import { Sheet } from '@/components/ui/Sheet';
import { useAppStore } from '@/stores/useAppStore';

export function DashboardMapPage() {
  const { t } = useTranslation();
  const courses = useAppStore((s) => s.courses);
  const modules = useAppStore((s) => s.modules);
  const lessons = useAppStore((s) => s.lessons);
  const activeCourseId = useAppStore((s) => s.activeCourseId);
  const completedLessons = useAppStore((s) => s.progress.completedLessons);
  const startLesson = useAppStore((s) => s.startLesson);
  const startExam = useAppStore((s) => s.startExam);
  const setRoute = useAppStore((s) => s.setRoute);
  const loadDemoCourse = useAppStore((s) => s.loadDemoCourse);

  const [midtermOpen, setMidtermOpen] = useState(false);
  const [selectedModIds, setSelectedModIds] = useState<string[]>([]);
  const [midtermMinutes, setMidtermMinutes] = useState<number>(15);

  const activeCourse = courses.find((c) => c.id === activeCourseId) ?? null;
  const courseModules = activeCourse
    ? modules
        .filter((m) => m.courseId === activeCourse.id)
        .sort((a, b) => a.order - b.order)
    : [];

  if (!activeCourse || courseModules.length === 0) {
    return (
      <main className="max-w-md mx-auto pt-10 pb-28 px-4">
        <div className="page-card rounded-lg p-6 text-center space-y-5">
          <div className="flex justify-center">
            <BookmarkMascot state="idle" size={88} />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl md:text-2xl font-extrabold leading-[1.3] text-text">
              {t('map.emptyTitle')}
            </h1>
            <p className="text-sm md:text-base font-medium leading-[1.6] text-muted">
              {t('map.emptyBody')}
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <PressButton variant="primary" fullWidth onClick={() => setRoute('upload')}>
              <Upload className="w-5 h-5" strokeWidth={2.5} />
              <span>{t('map.uploadButton')}</span>
            </PressButton>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <PressButton
                variant="surface"
                fullWidth
                onClick={() => void loadDemoCourse('en')}
              >
                <Sparkles className="w-4 h-4 text-primary shrink-0" strokeWidth={2.5} />
                <span className="text-xs sm:text-sm truncate">{t('map.trySampleEn')}</span>
              </PressButton>
              <PressButton
                variant="surface"
                fullWidth
                onClick={() => void loadDemoCourse('ar')}
              >
                <Sparkles className="w-4 h-4 text-primary shrink-0" strokeWidth={2.5} />
                <span className="text-xs sm:text-sm truncate">{t('map.trySampleAr')}</span>
              </PressButton>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // Determine the single "current" lesson across the course
  const orderedAllLessons = courseModules.flatMap((mod) =>
    lessons
      .filter((l) => l.moduleId === mod.id)
      .sort((a, b) => a.order - b.order),
  );
  const firstUncompletedId =
    orderedAllLessons.find((l) => !completedLessons[l.id])?.id ?? null;

  return (
    <main className="max-w-md mx-auto pt-6 pb-28 px-4 space-y-8">
      {courseModules.map((mod) => {
        const modLessons = lessons
          .filter((l) => l.moduleId === mod.id)
          .sort((a, b) => a.order - b.order);

        const completedCount = modLessons.filter((l) => Boolean(completedLessons[l.id])).length;
        const standardLessons = modLessons.filter((l) => l.kind === 'standard');
        const allStandardDone = standardLessons.every((l) => Boolean(completedLessons[l.id]));

        return (
          <section key={mod.id} className="space-y-3" aria-label={mod.title}>
            <ModuleHeader
              module={mod}
              completedCount={completedCount}
              totalCount={modLessons.length}
            />

            <div className="space-y-3 ps-2 border-s-2 border-border">
              {modLessons.map((lesson) => {
                const isDone = Boolean(completedLessons[lesson.id]);

                if (lesson.kind === 'boss') {
                  const bossStatus = isDone
                    ? 'completed'
                    : allStandardDone || lesson.id === firstUncompletedId
                      ? 'unlocked'
                      : 'locked';

                  return (
                    <BossCard
                      key={lesson.id}
                      lesson={lesson}
                      status={bossStatus}
                      onStart={startLesson}
                    />
                  );
                }

                const cardStatus: LessonCardStatus = isDone
                  ? 'completed'
                  : lesson.id === firstUncompletedId
                    ? 'current'
                    : 'locked';

                return (
                  <LessonCard
                    key={lesson.id}
                    lesson={lesson}
                    status={cardStatus}
                    onStart={startLesson}
                  />
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Timed Midterm & Final Exam Nodes */}
      <section className="space-y-3 pt-2" aria-label="Exams">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="page-card rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-primary dark:text-[#A9A2FF]">
              <Clock className="w-4 h-4" strokeWidth={2.5} />
              <span>{t('exam.midtermTitle')}</span>
            </div>
            <p className="text-xs font-medium text-muted">{t('exam.midtermDesc')}</p>
            <PressButton
              variant="surface"
              fullWidth
              onClick={() => {
                setSelectedModIds(courseModules.slice(0, Math.min(6, courseModules.length)).map((m) => m.id));
                setMidtermOpen(true);
              }}
            >
              {t('exam.startMidterm')}
            </PressButton>
          </div>

          <div className="page-card-boss rounded-lg p-4 text-white space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-highlight">
              <GraduationCap className="w-4 h-4" strokeWidth={2.5} />
              <span>{t('exam.finalTitle')}</span>
            </div>
            <p className="text-xs font-medium text-white/75">{t('exam.finalDesc')}</p>
            <PressButton
              variant="highlight"
              fullWidth
              onClick={() =>
                startExam({
                  kind: 'final',
                  moduleIds: courseModules.map((m) => m.id),
                  durationSeconds: 0, // defaults to 1 min per question
                })
              }
            >
              {t('exam.startFinal')}
            </PressButton>
          </div>
        </div>
      </section>

      <div className="pt-2">
        <PressButton variant="surface" fullWidth onClick={() => setRoute('upload')}>
          <Plus className="w-5 h-5" strokeWidth={2.5} />
          <span>{t('map.addModule')}</span>
        </PressButton>
      </div>

      <Sheet
        open={midtermOpen}
        onClose={() => setMidtermOpen(false)}
        title={t('exam.midtermSetupTitle')}
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-extrabold text-muted">{t('exam.selectModules')}</div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {courseModules.map((mod) => {
                const checked = selectedModIds.includes(mod.id);
                return (
                  <label
                    key={mod.id}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg bg-surface border border-border cursor-pointer text-sm font-bold text-text"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedModIds((prev) =>
                          checked ? prev.filter((id) => id !== mod.id) : [...prev, mod.id],
                        )
                      }
                      className="w-4 h-4 accent-primary"
                    />
                    <span className="truncate" dir="auto">
                      {mod.title}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-extrabold text-muted">{t('exam.duration')}</div>
            <div className="grid grid-cols-3 gap-2">
              {[15, 30, 45].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setMidtermMinutes(mins)}
                  className={[
                    'min-h-11 rounded-lg border-2 text-xs font-extrabold',
                    midtermMinutes === mins
                      ? 'option-selected'
                      : 'bg-bg border-border text-text hover:bg-surface',
                  ].join(' ')}
                >
                  {mins} {t('exam.minutes')}
                </button>
              ))}
            </div>
          </div>

          <PressButton
            variant="primary"
            fullWidth
            disabled={selectedModIds.length === 0}
            onClick={() => {
              setMidtermOpen(false);
              startExam({
                kind: 'midterm',
                moduleIds: selectedModIds,
                durationSeconds: midtermMinutes * 60,
              });
            }}
          >
            {t('exam.launchExam')}
          </PressButton>
        </div>
      </Sheet>
    </main>
  );
}
