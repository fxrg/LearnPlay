import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Flame, Gem, Target, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BookmarkMascot } from '@/components/mascot/BookmarkMascot';
import { PressButton } from '@/components/ui/PressButton';
import { Sheet } from '@/components/ui/Sheet';
import { useAppStore } from '@/stores/useAppStore';

export function SummaryPage() {
  const { t } = useTranslation();
  const summary = useAppStore((s) => s.lastSummary);
  const lessons = useAppStore((s) => s.lessons);
  const setRoute = useAppStore((s) => s.setRoute);
  const [streakModalOpen, setStreakModalOpen] = useState(() => Boolean(summary?.isNewDailyStreakDay));

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    void confetti({
      particleCount: 55,
      spread: 65,
      origin: { y: 0.65 },
      colors: ['#4B3FD1', '#FFD84D', '#0E7C66', '#FF8A4C'],
    });
  }, []);

  if (!summary) {
    return (
      <main className="max-w-md mx-auto pt-12 px-4 text-center space-y-4">
        <PressButton onClick={() => setRoute('map')}>{t('summary.continue')}</PressButton>
      </main>
    );
  }

  const lesson = lessons.find((l) => l.id === summary.lessonId);
  const mistakeQuestions =
    lesson?.questions.filter((q) => summary.mistakeQuestionIds.includes(q.id)) ?? [];

  return (
    <main className="min-h-[100dvh] flex flex-col justify-between max-w-md mx-auto px-4 pt-[calc(env(safe-area-inset-top)+2rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] gap-6">
      <div className="space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <BookmarkMascot state="celebrate" size={96} />
          </div>
          <h1 className="text-2xl font-extrabold text-text">
            {summary.isBoss ? t('summary.bossTitle') : t('summary.title')}
          </h1>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="page-card rounded-lg p-3.5 flex items-center gap-3">
            <Zap className="w-6 h-6 text-highlight-dark shrink-0" strokeWidth={2.5} />
            <div>
              <div className="text-xs font-bold text-muted">{t('summary.xp')}</div>
              <div className="text-lg font-extrabold tabular-nums text-text">
                +{summary.xpEarned}
              </div>
            </div>
          </div>

          <div className="page-card rounded-lg p-3.5 flex items-center gap-3">
            <Target className="w-6 h-6 text-success shrink-0" strokeWidth={2.5} />
            <div>
              <div className="text-xs font-bold text-muted">{t('summary.accuracy')}</div>
              <div className="text-lg font-extrabold tabular-nums text-text">
                {summary.accuracy}%
              </div>
            </div>
          </div>

          <div className="page-card rounded-lg p-3.5 flex items-center gap-3">
            <Gem className="w-6 h-6 text-primary shrink-0" strokeWidth={2.5} />
            <div>
              <div className="text-xs font-bold text-muted">{t('summary.gems')}</div>
              <div className="text-lg font-extrabold tabular-nums text-text">
                +{summary.gemsEarned}
              </div>
            </div>
          </div>

          <div className="page-card rounded-lg p-3.5 flex items-center gap-3">
            <Flame className="w-6 h-6 text-flame-dark shrink-0" strokeWidth={2.5} />
            <div>
              <div className="text-xs font-bold text-muted">{t('summary.streak')}</div>
              <div className="text-lg font-extrabold tabular-nums text-text">
                {summary.streakCount}
              </div>
            </div>
          </div>
        </div>

        {/* Mistakes review list */}
        <div className="page-card rounded-lg p-4 space-y-3">
          {mistakeQuestions.length === 0 ? (
            <div className="flex items-center gap-2 text-sm font-bold text-success">
              <CheckCircle2 className="w-5 h-5 shrink-0" strokeWidth={2.5} />
              <span>{t('summary.perfectRun')}</span>
            </div>
          ) : (
            <>
              <h2 className="text-sm font-extrabold text-text">{t('summary.mistakesTitle')}</h2>
              <ul className="space-y-2">
                {mistakeQuestions.map((q) => (
                  <li
                    key={q.id}
                    className="text-xs md:text-sm font-medium text-muted bg-surface p-2.5 rounded-lg border border-border"
                    dir="auto"
                  >
                    {q.explanation}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <PressButton variant="primary" fullWidth onClick={() => setRoute('map')}>
        {t('summary.continue')}
      </PressButton>

      <Sheet
        open={streakModalOpen}
        onClose={() => setStreakModalOpen(false)}
        title={t('summary.dailyStreakModalTitle')}
      >
        <div className="text-center space-y-4 py-2">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-flame/20 border-2 border-flame flex items-center justify-center">
            <Flame className="w-9 h-9 text-flame-dark fill-flame" strokeWidth={2.5} />
          </div>
          <div className="text-3xl font-extrabold tabular-nums text-text">
            {summary.streakCount} {t('summary.streak')}
          </div>
          <p className="text-sm font-medium text-muted leading-relaxed">
            {t('summary.dailyStreakModalBody')}
          </p>
          <PressButton variant="highlight" fullWidth onClick={() => setStreakModalOpen(false)}>
            {t('lesson.continue')}
          </PressButton>
        </div>
      </Sheet>
    </main>
  );
}
