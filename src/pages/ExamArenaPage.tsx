import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, GraduationCap, X, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { McqQuestion, TrueFalseQuestion } from '@/types/curriculum';
import { shuffleWithRng, createSeededRng } from '@/core/generation/rng';
import { formatCountdownMs } from '@/components/hud/HeartCountdown';
import { MCQView } from '@/components/questions/MCQView';
import { TrueFalseView } from '@/components/questions/TrueFalseView';
import { PressButton } from '@/components/ui/PressButton';
import { Sheet } from '@/components/ui/Sheet';
import { soundEngine } from '@/services/sound';
import { useAppStore } from '@/stores/useAppStore';

type ExamQuestion = (McqQuestion | TrueFalseQuestion) & { moduleId: string };

interface ModuleBreakdown {
  moduleId: string;
  moduleTitle: string;
  correct: number;
  total: number;
}

export function ExamArenaPage() {
  const { t } = useTranslation();
  const activeExam = useAppStore((s) => s.activeExam);
  const modules = useAppStore((s) => s.modules);
  const lessons = useAppStore((s) => s.lessons);
  const setRoute = useAppStore((s) => s.setRoute);

  const examQuestions = useMemo<ExamQuestion[]>(() => {
    if (!activeExam) return [];
    const selectedSet = new Set(activeExam.moduleIds);
    const pool: ExamQuestion[] = [];
    const seen = new Set<string>();

    for (const lesson of lessons) {
      if (!selectedSet.has(lesson.moduleId)) continue;
      for (const q of lesson.questions) {
        if ((q.type === 'mcq' || q.type === 'true_false') && !seen.has(q.id)) {
          seen.add(q.id);
          pool.push({ ...q, moduleId: lesson.moduleId });
        }
      }
    }

    const rng = createSeededRng(Date.now() % 100000);
    const shuffled = shuffleWithRng(pool, rng);
    const limit = activeExam.kind === 'final' ? 60 : 35;
    return shuffled.slice(0, Math.min(limit, shuffled.length));
  }, [activeExam, lessons]);

  const initialSeconds = useMemo(() => {
    if (!activeExam) return 900;
    if (activeExam.durationSeconds > 0) return activeExam.durationSeconds;
    return Math.max(60, examQuestions.length * 60);
  }, [activeExam, examQuestions.length]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [submitted, setSubmitted] = useState(false);
  const [quitOpen, setQuitOpen] = useState(false);

  const handleSubmit = useCallback(() => {
    setSubmitted(true);
    soundEngine.play('level-up');
  }, []);

  useEffect(() => {
    if (submitted || examQuestions.length === 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [examQuestions.length, handleSubmit, submitted]);

  if (!activeExam || examQuestions.length === 0) {
    return (
      <main className="h-[100dvh] flex flex-col items-center justify-center p-6 text-center gap-4">
        <p className="text-base font-bold text-muted">{t('exam.noQuestions')}</p>
        <PressButton onClick={() => setRoute('map')}>{t('summary.continue')}</PressButton>
      </main>
    );
  }

  if (submitted) {
    let correctCount = 0;
    const byModule = new Map<string, { correct: number; total: number }>();

    for (const q of examQuestions) {
      const entry = byModule.get(q.moduleId) ?? { correct: 0, total: 0 };
      entry.total += 1;
      const userAns = answers[q.id];
      const isRight = userAns !== undefined && userAns === q.answer;
      if (isRight) {
        correctCount += 1;
        entry.correct += 1;
      }
      byModule.set(q.moduleId, entry);
    }

    const gradePct = Math.round((correctCount / examQuestions.length) * 100);
    const breakdowns: ModuleBreakdown[] = Array.from(byModule.entries()).map(([modId, stats]) => ({
      moduleId: modId,
      moduleTitle: modules.find((m) => m.id === modId)?.title ?? modId,
      correct: stats.correct,
      total: stats.total,
    }));
    const weakModules = breakdowns.filter((b) => b.total > 0 && b.correct / b.total < 0.7);

    return (
      <main className="min-h-[100dvh] max-w-md mx-auto px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] flex flex-col justify-between gap-6">
        <div className="space-y-5">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-boss text-white flex items-center justify-center border-2 border-primary">
              <GraduationCap className="w-7 h-7 text-highlight" strokeWidth={2.5} />
            </div>
            <h1 className="text-2xl font-extrabold text-text">
              {activeExam.kind === 'final' ? t('exam.finalResults') : t('exam.midtermResults')}
            </h1>
            <div className="text-4xl font-extrabold tabular-nums text-primary dark:text-[#A9A2FF]">
              {gradePct}%
            </div>
            <p className="text-sm font-bold text-muted">
              {correctCount} / {examQuestions.length}
            </p>
          </div>

          {weakModules.length > 0 && (
            <div className="page-card rounded-lg p-4 border-danger/60 space-y-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-danger">
                <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                <span>{t('exam.needsRevision')}</span>
              </div>
              <ul className="space-y-1.5">
                {weakModules.map((wm) => (
                  <li key={wm.moduleId} className="text-xs font-bold text-text" dir="auto">
                    • {wm.moduleTitle} ({wm.correct}/{wm.total})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="page-card rounded-lg p-4 space-y-2.5">
            <h2 className="text-sm font-extrabold text-text">{t('exam.moduleBreakdown')}</h2>
            <div className="space-y-2">
              {breakdowns.map((b) => {
                const pct = Math.round((b.correct / b.total) * 100);
                const passed = pct >= 70;
                return (
                  <div
                    key={b.moduleId}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-surface border border-border text-xs font-bold"
                  >
                    <span className="truncate flex-1 text-text" dir="auto">
                      {b.moduleTitle}
                    </span>
                    <span className={passed ? 'text-success' : 'text-danger'}>
                      {passed ? (
                        <CheckCircle2 className="w-4 h-4 inline me-1" strokeWidth={2.5} />
                      ) : (
                        <XCircle className="w-4 h-4 inline me-1" strokeWidth={2.5} />
                      )}
                      {b.correct}/{b.total} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <PressButton variant="primary" fullWidth onClick={() => setRoute('map')}>
          {t('summary.continue')}
        </PressButton>
      </main>
    );
  }

  const currentQuestion = examQuestions[currentIdx];
  if (!currentQuestion) return null;

  const selectedAnswer = answers[currentQuestion.id];
  const isLast = currentIdx === examQuestions.length - 1;
  const lowTime = secondsLeft <= 60;

  return (
    <div className="h-[100dvh] flex flex-col bg-bg overflow-hidden">
      <header className="shrink-0 border-b-2 border-border bg-bg pt-[env(safe-area-inset-top)]">
        <div className="max-w-2xl mx-auto h-16 px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setQuitOpen(true)}
            aria-label={t('lesson.leave')}
            className="min-w-12 min-h-12 -ms-2 inline-flex items-center justify-center rounded-xl text-muted hover:bg-surface hover:text-text"
          >
            <X className="w-6 h-6" strokeWidth={2.5} />
          </button>

          <div className="text-sm font-extrabold text-text tabular-nums">
            {currentIdx + 1} / {examQuestions.length}
          </div>

          <div
            className={[
              'px-2.5 py-1 rounded-lg border-2 flex items-center gap-1.5 text-sm font-extrabold tabular-nums',
              lowTime
                ? 'border-danger text-danger bg-danger/10 animate-pulse'
                : 'border-border text-text bg-surface',
            ].join(' ')}
            dir="ltr"
          >
            <Clock className="w-4 h-4" strokeWidth={2.5} />
            <span>{formatCountdownMs(secondsLeft * 1000)}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
          <span className="text-xs font-extrabold text-primary dark:text-[#A9A2FF]">
            {activeExam.kind === 'final' ? t('exam.finalBadge') : t('exam.midtermBadge')}
          </span>

          {currentQuestion.type === 'mcq' ? (
            <MCQView
              question={currentQuestion}
              selectedIndex={typeof selectedAnswer === 'number' ? selectedAnswer : null}
              checked={false}
              onSelect={(idx) =>
                setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }))
              }
            />
          ) : (
            <TrueFalseView
              question={currentQuestion}
              selectedValue={typeof selectedAnswer === 'boolean' ? selectedAnswer : null}
              checked={false}
              onSelect={(val) =>
                setAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }))
              }
            />
          )}
        </div>
      </main>

      <footer className="shrink-0 border-t-2 border-border bg-bg pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-2xl mx-auto px-4 py-3.5 flex items-center gap-2.5">
          {currentIdx > 0 && (
            <PressButton
              variant="surface"
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            >
              {t('exam.prev')}
            </PressButton>
          )}

          {isLast ? (
            <PressButton variant="success" fullWidth onClick={handleSubmit}>
              {t('exam.submit')}
            </PressButton>
          ) : (
            <PressButton
              variant="primary"
              fullWidth
              onClick={() => setCurrentIdx((i) => Math.min(examQuestions.length - 1, i + 1))}
            >
              {t('exam.next')}
            </PressButton>
          )}
        </div>
      </footer>

      <Sheet open={quitOpen} onClose={() => setQuitOpen(false)} title={t('lesson.quitTitle')}>
        <div className="space-y-4">
          <p className="text-sm font-medium text-muted">{t('lesson.quitBody')}</p>
          <div className="space-y-2.5">
            <PressButton variant="primary" fullWidth onClick={() => setQuitOpen(false)}>
              {t('lesson.keepStudying')}
            </PressButton>
            <PressButton variant="danger" fullWidth onClick={() => setRoute('map')}>
              {t('lesson.leave')}
            </PressButton>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
