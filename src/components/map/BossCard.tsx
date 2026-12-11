import { CheckCircle2, Crown, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Lesson } from '@/types/curriculum';
import { PressButton } from '@/components/ui/PressButton';

interface BossCardProps {
  lesson: Lesson;
  status: 'completed' | 'unlocked' | 'locked';
  onStart: (lessonId: string) => void;
}

/**
 * Thick ink card holding the module stack (DESIGN.md §6).
 */
export function BossCard({ lesson, status, onStart }: BossCardProps) {
  const { t } = useTranslation();
  const isLocked = status === 'locked';
  const isCompleted = status === 'completed';

  return (
    <div
      className={[
        'page-card-boss rounded-lg p-4 text-white space-y-3 transition-opacity',
        isLocked ? 'opacity-65' : '',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-highlight">
            <Crown className="w-4 h-4" strokeWidth={2.5} />
            <span>{t('map.bossTitle')}</span>
          </div>
          <h3 className="text-lg font-extrabold leading-snug text-white" dir="auto">
            {lesson.title}
          </h3>
          <p className="text-xs text-white/75 font-medium">
            {isLocked ? t('map.bossLockedHint') : t('map.bossSubtitle')}
          </p>
        </div>

        {isCompleted ? (
          <CheckCircle2 className="w-6 h-6 shrink-0 text-[#6FD9BD]" strokeWidth={2.5} />
        ) : isLocked ? (
          <Lock className="w-5 h-5 shrink-0 text-white/60" strokeWidth={2.5} />
        ) : null}
      </div>

      {!isLocked && (
        <PressButton variant="highlight" fullWidth onClick={() => onStart(lesson.id)}>
          {isCompleted ? t('map.review') : t('map.start')}
        </PressButton>
      )}
    </div>
  );
}
