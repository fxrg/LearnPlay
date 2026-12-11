import { CheckCircle2, Lock, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Lesson } from '@/types/curriculum';
import { PressButton } from '@/components/ui/PressButton';

export type LessonCardStatus = 'completed' | 'current' | 'locked';

interface LessonCardProps {
  lesson: Lesson;
  status: LessonCardStatus;
  onStart: (lessonId: string) => void;
}

/**
 * Wide slide-stack card (DESIGN.md §6):
 * - Completed: collapsed, success check
 * - Current: opened, highlighter stripe on title, Start button
 * - Locked: stacked edges, muted, lock
 */
export function LessonCard({ lesson, status, onStart }: LessonCardProps) {
  const { t } = useTranslation();
  const [startSlide, endSlide] = lesson.slideRange;
  const rangeLabel = t('map.slidesRange', { start: startSlide, end: endSlide });
  const cardCountLabel = t('map.questionCount', { count: lesson.questions.length });

  if (status === 'completed') {
    return (
      <button
        type="button"
        onClick={() => onStart(lesson.id)}
        className="w-full page-card rounded-lg px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-surface transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
      >
        <div className="flex items-center gap-3 min-w-0">
          <CheckCircle2 className="w-6 h-6 shrink-0 text-success" strokeWidth={2.5} />
          <div className="min-w-0">
            <div className="text-base font-bold text-text truncate" dir="auto">
              {lesson.title}
            </div>
            <div className="text-xs font-medium text-muted">
              {rangeLabel} • {t('map.completed')}
            </div>
          </div>
        </div>
        <span className="shrink-0 text-xs font-extrabold text-success px-2.5 py-1 rounded-lg bg-success/10">
          {t('map.review')}
        </span>
      </button>
    );
  }

  if (status === 'current') {
    return (
      <div className="page-card rounded-lg p-4 space-y-3 border-primary dark:border-[#6C61E8]">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-muted">
            <span>{rangeLabel}</span>
            <span>{cardCountLabel}</span>
          </div>
          <h3 className="text-lg font-extrabold text-text leading-snug" dir="auto">
            <span className="highlighter-mark">{lesson.title}</span>
          </h3>
        </div>

        <PressButton variant="primary" fullWidth onClick={() => onStart(lesson.id)}>
          <Play className="w-4 h-4 fill-current" strokeWidth={2.5} />
          <span>{t('map.start')}</span>
        </PressButton>
      </div>
    );
  }

  return (
    <div
      aria-disabled="true"
      className="page-card rounded-lg px-4 py-3.5 opacity-60 flex items-center justify-between gap-3 select-none"
    >
      <div className="min-w-0">
        <div className="text-sm font-bold text-muted truncate" dir="auto">
          {lesson.title}
        </div>
        <div className="text-xs font-medium text-muted">
          {rangeLabel} • {cardCountLabel}
        </div>
      </div>
      <div className="shrink-0 flex items-center gap-1 text-xs font-bold text-muted">
        <Lock className="w-4 h-4" strokeWidth={2.5} />
        <span className="sr-only">{t('map.locked')}</span>
      </div>
    </div>
  );
}
