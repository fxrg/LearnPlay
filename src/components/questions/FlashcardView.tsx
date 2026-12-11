import { RotateCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { FlashcardQuestion } from '@/types/curriculum';

interface FlashcardViewProps {
  question: FlashcardQuestion;
  flipped: boolean;
  onFlip: () => void;
}

export function FlashcardView({ question, flipped, onFlip }: FlashcardViewProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={onFlip}
      className="w-full page-card rounded-lg p-6 min-h-[220px] flex flex-col items-center justify-center text-center gap-4 hover:bg-surface/60 transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-muted">
        <RotateCw className="w-3.5 h-3.5" strokeWidth={2.5} />
        <span>{t('lesson.types.flashcard')}</span>
      </span>

      <div
        className="text-2xl md:text-3xl font-extrabold leading-[1.3] text-text"
        dir="auto"
      >
        <span className="highlighter-mark">{question.term}</span>
      </div>

      {flipped ? (
        <div
          className="pt-3 border-t-2 border-border w-full text-sm md:text-base font-medium leading-[1.6] text-text"
          dir="auto"
        >
          {question.definition}
        </div>
      ) : (
        <p className="text-sm font-bold text-primary dark:text-[#A9A2FF]">
          {t('lesson.flipCard')}
        </p>
      )}
    </button>
  );
}
