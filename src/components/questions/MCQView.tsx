import { useEffect } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { McqQuestion } from '@/types/curriculum';

interface MCQViewProps {
  question: McqQuestion;
  selectedIndex: number | null;
  checked: boolean;
  onSelect: (index: number) => void;
}

export function MCQView({ question, selectedIndex, checked, onSelect }: MCQViewProps) {
  useEffect(() => {
    if (checked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = Number.parseInt(e.key, 10) - 1;
      if (idx >= 0 && idx < question.options.length) {
        onSelect(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [checked, question.options.length, onSelect]);

  return (
    <div className="space-y-4">
      <h2 className="text-lg md:text-xl font-bold leading-[1.5] text-text" dir="auto">
        {question.prompt}
      </h2>

      <div className="space-y-2.5" role="radiogroup" aria-label={question.prompt}>
        {question.options.map((opt, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrect = idx === question.answer;

          let stateClass = 'bg-bg border-border hover:bg-surface text-text';
          if (checked) {
            if (isCorrect) stateClass = 'option-correct';
            else if (isSelected && !isCorrect) stateClass = 'option-wrong';
            else stateClass = 'bg-bg border-border text-muted opacity-70';
          } else if (isSelected) {
            stateClass = 'option-selected';
          }

          return (
            <button
              key={idx}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={checked}
              onClick={() => onSelect(idx)}
              className={[
                'w-full min-h-14 px-4 py-3 rounded-lg border-2 flex items-center gap-3 text-start transition-colors',
                'outline-none focus-visible:ring-4 focus-visible:ring-primary/50',
                stateClass,
              ].join(' ')}
            >
              <span className="hidden md:flex w-7 h-7 shrink-0 items-center justify-center rounded-md border border-current/30 text-xs font-extrabold tabular-nums">
                {idx + 1}
              </span>
              <span className="flex-1 text-sm md:text-base font-medium leading-[1.5]" dir="auto">
                {opt}
              </span>
              {checked && isCorrect && (
                <CheckCircle2 className="w-5 h-5 shrink-0" strokeWidth={2.5} aria-label="Correct" />
              )}
              {checked && isSelected && !isCorrect && (
                <XCircle className="w-5 h-5 shrink-0" strokeWidth={2.5} aria-label="Incorrect" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
