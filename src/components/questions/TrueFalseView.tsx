import { useEffect } from 'react';
import { Check, CheckCircle2, X, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TrueFalseQuestion } from '@/types/curriculum';

interface TrueFalseViewProps {
  question: TrueFalseQuestion;
  selectedValue: boolean | null;
  checked: boolean;
  onSelect: (value: boolean) => void;
}

export function TrueFalseView({
  question,
  selectedValue,
  checked,
  onSelect,
}: TrueFalseViewProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (checked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key.toLowerCase() === 't') onSelect(true);
      if (e.key === '2' || e.key.toLowerCase() === 'f') onSelect(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [checked, onSelect]);

  const choices: { value: boolean; label: string; keyNum: string }[] = [
    { value: true, label: t('lesson.trueLabel'), keyNum: '1' },
    { value: false, label: t('lesson.falseLabel'), keyNum: '2' },
  ];

  return (
    <div className="space-y-5">
      <div className="page-card rounded-lg p-5">
        <p className="text-lg md:text-xl font-bold leading-[1.5] text-text" dir="auto">
          {question.prompt}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {choices.map(({ value, label, keyNum }) => {
          const isSelected = selectedValue === value;
          const isCorrect = value === question.answer;

          let stateClass = 'bg-bg border-border hover:bg-surface text-text';
          if (checked) {
            if (isCorrect) stateClass = 'option-correct';
            else if (isSelected && !isCorrect) stateClass = 'option-wrong';
            else stateClass = 'bg-bg border-border text-muted opacity-65';
          } else if (isSelected) {
            stateClass = 'option-selected';
          }

          return (
            <button
              key={String(value)}
              type="button"
              disabled={checked}
              onClick={() => onSelect(value)}
              className={[
                'min-h-20 px-4 py-4 rounded-xl border-2 flex flex-col items-center justify-center gap-1.5 font-extrabold text-base transition-colors',
                'outline-none focus-visible:ring-4 focus-visible:ring-primary/50',
                stateClass,
              ].join(' ')}
            >
              {checked && isCorrect ? (
                <CheckCircle2 className="w-6 h-6" strokeWidth={2.5} />
              ) : checked && isSelected && !isCorrect ? (
                <XCircle className="w-6 h-6" strokeWidth={2.5} />
              ) : value ? (
                <Check className="w-6 h-6" strokeWidth={2.5} />
              ) : (
                <X className="w-6 h-6" strokeWidth={2.5} />
              )}
              <span>{label}</span>
              <span className="hidden md:inline text-[11px] opacity-60 font-mono">[{keyNum}]</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
