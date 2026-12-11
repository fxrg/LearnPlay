import { useEffect } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { FillBlankQuestion } from '@/types/curriculum';

interface FillBlankViewProps {
  question: FillBlankQuestion;
  selectedOption: string | null;
  checked: boolean;
  onSelect: (option: string) => void;
}

export function FillBlankView({
  question,
  selectedOption,
  checked,
  onSelect,
}: FillBlankViewProps) {
  useEffect(() => {
    if (checked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = Number.parseInt(e.key, 10) - 1;
      const opt = question.options[idx];
      if (opt !== undefined) onSelect(opt);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [checked, question.options, onSelect]);

  const parts = question.prompt.split('______');

  return (
    <div className="space-y-4">
      <div className="page-card rounded-lg p-4">
        <p className="text-lg md:text-xl font-bold leading-[1.6] text-text" dir="auto">
          {parts[0]}
          <span className="inline-block mx-1 px-3 py-0.5 rounded-md bg-highlight/60 dark:bg-highlight/30 border-b-2 border-ink dark:border-highlight font-extrabold text-ink dark:text-highlight">
            {selectedOption ?? '______'}
          </span>
          {parts.slice(1).join('______')}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {question.options.map((opt, idx) => {
          const isSelected = selectedOption === opt;
          const isCorrect = opt === question.answer;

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
              key={opt}
              type="button"
              disabled={checked}
              onClick={() => onSelect(opt)}
              className={[
                'min-h-14 px-4 py-3 rounded-lg border-2 flex items-center gap-3 text-start transition-colors',
                'outline-none focus-visible:ring-4 focus-visible:ring-primary/50',
                stateClass,
              ].join(' ')}
            >
              <span className="hidden md:flex w-7 h-7 shrink-0 items-center justify-center rounded-md border border-current/30 text-xs font-extrabold tabular-nums">
                {idx + 1}
              </span>
              <span className="flex-1 text-sm md:text-base font-bold" dir="auto">
                {opt}
              </span>
              {checked && isCorrect && (
                <CheckCircle2 className="w-5 h-5 shrink-0" strokeWidth={2.5} />
              )}
              {checked && isSelected && !isCorrect && (
                <XCircle className="w-5 h-5 shrink-0" strokeWidth={2.5} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
