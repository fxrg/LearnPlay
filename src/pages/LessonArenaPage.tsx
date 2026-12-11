import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Flame, Gem, Heart, HeartCrack, Trash2, X, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Question } from '@/types/curriculum';
import { GAME_CONFIG } from '@/core/game/config';
import { evaluateAnswerCombo } from '@/core/game/combo';
import { HeartCountdown } from '@/components/hud/HeartCountdown';
import { BookmarkMascot, type MascotState } from '@/components/mascot/BookmarkMascot';
import { FillBlankView } from '@/components/questions/FillBlankView';
import { FlashcardView } from '@/components/questions/FlashcardView';
import { MatchingView } from '@/components/questions/MatchingView';
import { MCQView } from '@/components/questions/MCQView';
import { OrderingView } from '@/components/questions/OrderingView';
import { TrueFalseView } from '@/components/questions/TrueFalseView';
import { PressButton } from '@/components/ui/PressButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Sheet } from '@/components/ui/Sheet';
import { soundEngine } from '@/services/sound';
import { useAppStore } from '@/stores/useAppStore';

export function LessonArenaPage() {
  const { t, i18n } = useTranslation();
  const activeLessonId = useAppStore((s) => s.activeLessonId);
  const lessons = useAppStore((s) => s.lessons);
  const progress = useAppStore((s) => s.progress);
  const setRoute = useAppStore((s) => s.setRoute);
  const loseHeart = useAppStore((s) => s.loseHeart);
  const refillHeartsWithGems = useAppStore((s) => s.refillHeartsWithGems);
  const awardPracticeHeart = useAppStore((s) => s.awardPracticeHeart);
  const completeLesson = useAppStore((s) => s.completeLesson);
  const removeQuestionFromLesson = useAppStore((s) => s.removeQuestionFromLesson);
  const pushToast = useAppStore((s) => s.pushToast);

  const lesson = lessons.find((l) => l.id === activeLessonId) ?? null;

  const [queue, setQueue] = useState<Question[]>(() => lesson?.questions ?? []);
  const [completedCount, setCompletedCount] = useState(0);
  const [attemptedIds, setAttemptedIds] = useState<Set<string>>(new Set());
  const [questionOutcomes, setQuestionOutcomes] = useState<Record<string, boolean>>({});
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);

  // Per-question interaction state
  const [flipped, setFlipped] = useState(false);
  const [mcqSelection, setMcqSelection] = useState<number | null>(null);
  const [fillSelection, setFillSelection] = useState<string | null>(null);
  const [tfSelection, setTfSelection] = useState<boolean | null>(null);
  const [orderingSelection, setOrderingSelection] = useState<string[]>([]);

  // Feedback state
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [quitOpen, setQuitOpen] = useState(false);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [heartBreakKey, setHeartBreakKey] = useState(0);

  const currentQuestion = queue[0] ?? null;
  const totalUnique = lesson?.questions.length ?? 1;
  const outOfHearts = progress.hearts <= 0 && !practiceOpen && currentQuestion?.type !== 'flashcard';

  // Practice cards for +1 heart recovery
  const practiceCards = useMemo(() => {
    const allFlashcards = lessons
      .flatMap((l) => l.questions)
      .filter((q) => q.type === 'flashcard');
    if (allFlashcards.length > 0) {
      return Array.from({ length: GAME_CONFIG.HEART_PRACTICE_CARDS }, (_, i) => {
        const card = allFlashcards[i % allFlashcards.length];
        return card?.type === 'flashcard'
          ? { term: card.term, definition: card.definition }
          : { term: 'Review', definition: 'Keep practicing!' };
      });
    }
    return Array.from({ length: GAME_CONFIG.HEART_PRACTICE_CARDS }, (_, i) => ({
      term: `Card ${i + 1}`,
      definition: lesson?.questions[i % (lesson.questions.length || 1)]?.explanation ?? '',
    }));
  }, [lessons, lesson]);

  const resetInteraction = useCallback(() => {
    setFlipped(false);
    setMcqSelection(null);
    setFillSelection(null);
    setTfSelection(null);
    setOrderingSelection([]);
    setChecked(false);
    setIsCorrect(false);
  }, []);

  const recordAnswer = useCallback(
    async (question: Question, correct: boolean) => {
      const isFirstTry = !attemptedIds.has(question.id);
      setAttemptedIds((prev) => new Set(prev).add(question.id));

      setQuestionOutcomes((prev) => ({
        ...prev,
        [question.id]: prev[question.id] ?? correct,
      }));

      const comboEval = evaluateAnswerCombo(combo, correct, isFirstTry);
      setCombo(comboEval.nextCombo);
      setMaxCombo((m) => Math.max(m, comboEval.nextCombo));
      setXpEarned((x) => x + comboEval.xpAwarded);

      setChecked(true);
      setIsCorrect(correct);

      if (correct) {
        soundEngine.play(comboEval.isDoubleXp ? 'combo' : 'correct');
      } else {
        soundEngine.play('wrong');
        if (question.type !== 'flashcard') {
          setHeartBreakKey((k) => k + 1);
          await loseHeart();
        }
      }
    },
    [attemptedIds, combo, loseHeart],
  );

  const handleCheck = useCallback(async () => {
    if (!currentQuestion || checked) return;

    let correct = false;
    switch (currentQuestion.type) {
      case 'mcq':
        correct = mcqSelection === currentQuestion.answer;
        break;
      case 'fill_blank':
        correct = fillSelection === currentQuestion.answer;
        break;
      case 'true_false':
        correct = tfSelection === currentQuestion.answer;
        break;
      case 'ordering':
        correct =
          orderingSelection.length === currentQuestion.items.length &&
          orderingSelection.every((item, i) => item === currentQuestion.items[i]);
        break;
      default:
        return;
    }

    await recordAnswer(currentQuestion, correct);
  }, [
    checked,
    currentQuestion,
    fillSelection,
    mcqSelection,
    orderingSelection,
    recordAnswer,
    tfSelection,
  ]);

  const handleContinue = useCallback(async () => {
    if (!currentQuestion || !lesson) return;

    let nextQueue: Question[];
    if (currentQuestion.type === 'flashcard' || isCorrect) {
      nextQueue = queue.slice(1);
      setCompletedCount((c) => c + 1);
    } else {
      // Wrong question goes to the end of the queue (AGENTS.md §9)
      nextQueue = [...queue.slice(1), currentQuestion];
    }

    resetInteraction();

    if (nextQueue.length === 0) {
      soundEngine.play('level-up');
      const gradedTotal = Object.keys(questionOutcomes).length;
      const correctFirstTry = Object.values(questionOutcomes).filter(Boolean).length;
      const lang = i18n.language?.startsWith('ar') ? 'ar' : 'en';

      await completeLesson({
        lessonId: lesson.id,
        moduleId: lesson.moduleId,
        isBoss: lesson.kind === 'boss',
        xpEarned: Math.max(xpEarned, GAME_CONFIG.XP_FIRST_TRY),
        correctFirstTry,
        totalQuestions: gradedTotal,
        maxCombo,
        questionOutcomes,
        lang,
      });
      return;
    }

    setQueue(nextQueue);
  }, [
    completeLesson,
    currentQuestion,
    i18n.language,
    isCorrect,
    lesson,
    maxCombo,
    questionOutcomes,
    queue,
    resetInteraction,
    xpEarned,
  ]);

  // Enter key submits / continues
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || quitOpen || outOfHearts || practiceOpen) return;
      if (!currentQuestion) return;
      if (currentQuestion.type === 'flashcard') {
        if (flipped) void handleContinue();
        else setFlipped(true);
        return;
      }
      if (checked) {
        void handleContinue();
      } else {
        void handleCheck();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [checked, currentQuestion, flipped, handleCheck, handleContinue, outOfHearts, practiceOpen, quitOpen]);

  if (!lesson || !currentQuestion) {
    return (
      <div className="h-[100dvh] flex flex-col items-center justify-center p-6 text-center gap-4">
        <p className="text-base font-bold text-muted">{t('upload.noQuestions')}</p>
        <PressButton onClick={() => setRoute('map')}>{t('summary.continue')}</PressButton>
      </div>
    );
  }

  const canCheck =
    (currentQuestion.type === 'mcq' && mcqSelection !== null) ||
    (currentQuestion.type === 'fill_blank' && fillSelection !== null) ||
    (currentQuestion.type === 'true_false' && tfSelection !== null) ||
    (currentQuestion.type === 'ordering' &&
      orderingSelection.length === currentQuestion.items.length);

  const mascotState: MascotState = checked
    ? isCorrect
      ? combo >= GAME_CONFIG.COMBO_MULTIPLIER_THRESHOLD
        ? 'celebrate'
        : 'happy'
      : 'sad'
    : combo >= GAME_CONFIG.COMBO_MULTIPLIER_THRESHOLD
      ? 'celebrate'
      : 'idle';

  const handleRemoveBadQuestion = async () => {
    await removeQuestionFromLesson(lesson.id, currentQuestion.id);
    pushToast(t('lesson.cardRemoved'), 'info');
    const nextQueue = queue.slice(1);
    resetInteraction();
    if (nextQueue.length === 0) {
      setRoute('map');
    } else {
      setQueue(nextQueue);
    }
  };

  return (
    <div className="h-[100dvh] flex flex-col bg-bg overflow-hidden">
      {/* 1. Header */}
      <header className="shrink-0 border-b-2 border-border bg-bg pt-[env(safe-area-inset-top)]">
        <div className="max-w-2xl mx-auto h-16 px-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setQuitOpen(true)}
            aria-label={t('lesson.leave')}
            className="min-w-12 min-h-12 -ms-2 inline-flex items-center justify-center rounded-xl text-muted hover:bg-surface hover:text-text outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
          >
            <X className="w-6 h-6" strokeWidth={2.5} />
          </button>

          <ProgressBar
            total={totalUnique}
            completed={Math.min(completedCount, totalUnique)}
            current={Math.min(completedCount, totalUnique - 1)}
          />

          {combo >= GAME_CONFIG.COMBO_SHOW_THRESHOLD && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="shrink-0 flex flex-col gap-0.5 px-2.5 py-1 rounded-lg bg-highlight text-ink"
            >
              <span className="inline-flex items-center gap-1 text-xs font-extrabold tabular-nums leading-none">
                <Flame className="w-3.5 h-3.5 text-flame-dark" strokeWidth={2.5} />
                {combo >= GAME_CONFIG.COMBO_MULTIPLIER_THRESHOLD
                  ? t('lesson.doubleXp')
                  : t('lesson.comboInRow', { count: combo })}
              </span>
              <span className="h-1 w-full rounded-full bg-ink/15 overflow-hidden">
                <motion.span
                  className="block h-full bg-flame-dark rounded-full"
                  initial={{ width: 0 }}
                  animate={{
                    width: `${Math.min(100, (combo / GAME_CONFIG.COMBO_MULTIPLIER_THRESHOLD) * 100)}%`,
                  }}
                  transition={{ duration: 0.25 }}
                />
              </span>
            </motion.div>
          )}

          <div
            className={`relative shrink-0 flex items-center gap-1 text-danger ${
              progress.hearts <= 1 ? 'animate-heart-low' : ''
            }`}
          >
            <Heart className="w-5 h-5 fill-danger" strokeWidth={2.5} />
            <span className="text-sm font-extrabold tabular-nums leading-none">
              {progress.hearts}
            </span>
            <HeartCountdown />

            <AnimatePresence>
              {heartBreakKey > 0 && (
                <motion.div
                  key={heartBreakKey}
                  initial={{ opacity: 1, y: 0, scale: 1.15, rotate: 0 }}
                  animate={{ opacity: 0, y: -24, scale: 0.85, rotate: -14 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.75, ease: 'easeOut' }}
                  className="pointer-events-none absolute -top-1 inset-x-0 flex items-center justify-center gap-0.5 text-danger font-extrabold text-xs"
                >
                  <HeartCrack className="w-5 h-5 fill-danger/30" strokeWidth={2.5} />
                  <span>-1</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* 2. Scrollable Stage */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-5 space-y-5">
          {/* Instruction bar + report/delete bad card */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-primary dark:text-[#A9A2FF]">
              {t(`lesson.types.${currentQuestion.type}`)} •{' '}
              {t('lesson.slideRef', { num: currentQuestion.sourceSlide })}
            </span>

            <button
              type="button"
              onClick={() => void handleRemoveBadQuestion()}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold text-muted hover:text-danger hover:bg-danger/10"
              title={t('lesson.reportBad')}
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span className="hidden sm:inline">{t('lesson.reportBad')}</span>
            </button>
          </div>

          {/* Mascot + Speech Bubble */}
          <div className="flex items-center gap-3">
            <BookmarkMascot state={mascotState} size={80} />
            <div className="flex-1 px-3.5 py-2.5 rounded-xl bg-surface border-2 border-border text-sm font-semibold text-text">
              {t(`lesson.mascot.${mascotState}`)}
            </div>
          </div>

          {/* Active Question View */}
          <div key={`${currentQuestion.id}-${queue.length}`}>
            {currentQuestion.type === 'flashcard' && (
              <FlashcardView
                question={currentQuestion}
                flipped={flipped}
                onFlip={() => setFlipped((f) => !f)}
              />
            )}

            {currentQuestion.type === 'mcq' && (
              <MCQView
                question={currentQuestion}
                selectedIndex={mcqSelection}
                checked={checked}
                onSelect={setMcqSelection}
              />
            )}

            {currentQuestion.type === 'fill_blank' && (
              <FillBlankView
                question={currentQuestion}
                selectedOption={fillSelection}
                checked={checked}
                onSelect={setFillSelection}
              />
            )}

            {currentQuestion.type === 'true_false' && (
              <TrueFalseView
                question={currentQuestion}
                selectedValue={tfSelection}
                checked={checked}
                onSelect={setTfSelection}
              />
            )}

            {currentQuestion.type === 'matching' && (
              <MatchingView
                question={currentQuestion}
                checked={checked}
                onComplete={(hadMistake) => void recordAnswer(currentQuestion, !hadMistake)}
              />
            )}

            {currentQuestion.type === 'ordering' && (
              <OrderingView
                question={currentQuestion}
                selectedOrder={orderingSelection}
                checked={checked}
                onChangeOrder={setOrderingSelection}
              />
            )}
          </div>
        </div>
      </main>

      {/* 3. Footer / Feedback Sheet */}
      <footer className="shrink-0 border-t-2 border-border bg-bg pb-[env(safe-area-inset-bottom)]">
        <AnimatePresence mode="wait">
          {checked ? (
            <motion.div
              key="feedback"
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className={[
                'px-4 py-4',
                isCorrect ? 'option-correct' : 'option-wrong',
              ].join(' ')}
            >
              <div className="max-w-2xl mx-auto space-y-3">
                <div className="flex items-start gap-2.5">
                  {isCorrect ? (
                    <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" strokeWidth={2.5} />
                  ) : (
                    <XCircle className="w-6 h-6 shrink-0 mt-0.5" strokeWidth={2.5} />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-base font-extrabold">
                      {isCorrect ? t('lesson.correctHeading') : t('lesson.wrongHeading')}
                    </div>
                    <p
                      className="text-sm font-medium leading-relaxed max-h-24 overflow-y-auto"
                      dir="auto"
                    >
                      {currentQuestion.explanation}
                    </p>
                  </div>
                </div>

                <PressButton
                  variant={isCorrect ? 'success' : 'danger'}
                  fullWidth
                  onClick={() => void handleContinue()}
                >
                  {t('lesson.continue')}
                </PressButton>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="action"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="max-w-2xl mx-auto px-4 py-3.5"
            >
              {currentQuestion.type === 'flashcard' ? (
                <PressButton
                  variant={flipped ? 'primary' : 'surface'}
                  fullWidth
                  onClick={() => (flipped ? void handleContinue() : setFlipped(true))}
                >
                  {flipped ? t('lesson.gotIt') : t('lesson.flipCard')}
                </PressButton>
              ) : currentQuestion.type === 'matching' ? (
                <PressButton variant="primary" fullWidth disabled>
                  {t('lesson.matchingHint')}
                </PressButton>
              ) : (
                <PressButton
                  variant="primary"
                  fullWidth
                  disabled={!canCheck}
                  onClick={() => void handleCheck()}
                >
                  {t('lesson.check')}
                </PressButton>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </footer>

      {/* Quit Confirmation Sheet */}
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

      {/* Out of Hearts Sheet (pauses lesson, keeps queue) */}
      <Sheet
        open={outOfHearts}
        onClose={() => setRoute('map')}
        title={t('lesson.outOfHeartsTitle')}
      >
        <div className="space-y-4">
          <p className="text-sm font-medium text-muted leading-relaxed">
            {t('lesson.outOfHeartsBody')}
          </p>
          <div className="space-y-2.5">
            <PressButton
              variant="primary"
              fullWidth
              disabled={progress.gems < GAME_CONFIG.HEART_REFILL_COST_GEMS}
              onClick={async () => {
                await refillHeartsWithGems();
              }}
            >
              <Gem className="w-4 h-4" strokeWidth={2.5} />
              <span>
                {progress.gems >= GAME_CONFIG.HEART_REFILL_COST_GEMS
                  ? t('lesson.refillGems')
                  : t('lesson.notEnoughGems')}
              </span>
            </PressButton>

            <PressButton
              variant="highlight"
              fullWidth
              onClick={() => {
                setPracticeIndex(0);
                setPracticeOpen(true);
              }}
            >
              <Heart className="w-4 h-4" strokeWidth={2.5} />
              <span>{t('lesson.practiceForHeart')}</span>
            </PressButton>
          </div>
        </div>
      </Sheet>

      {/* 5-Card Heart Practice Round */}
      <Sheet
        open={practiceOpen}
        onClose={() => setPracticeOpen(false)}
        title={`${t('lesson.practiceRoundTitle')} (${practiceIndex + 1}/${GAME_CONFIG.HEART_PRACTICE_CARDS})`}
      >
        <div className="space-y-4">
          <div className="page-card rounded-lg p-5 space-y-2 text-center">
            <div className="text-xl font-extrabold text-text" dir="auto">
              <span className="highlighter-mark">
                {practiceCards[practiceIndex]?.term ?? ''}
              </span>
            </div>
            <p className="text-sm font-medium text-muted" dir="auto">
              {practiceCards[practiceIndex]?.definition ?? ''}
            </p>
          </div>

          <PressButton
            variant="success"
            fullWidth
            onClick={async () => {
              if (practiceIndex + 1 >= GAME_CONFIG.HEART_PRACTICE_CARDS) {
                await awardPracticeHeart();
                setPracticeOpen(false);
                pushToast(t('lesson.practiceComplete'), 'success');
              } else {
                setPracticeIndex((i) => i + 1);
              }
            }}
          >
            {t('lesson.gotIt')}
          </PressButton>
        </div>
      </Sheet>
    </div>
  );
}
