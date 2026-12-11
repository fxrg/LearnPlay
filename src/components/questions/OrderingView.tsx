import { useMemo } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { OrderingQuestion } from '@/types/curriculum';
import { createSeededRng, shuffleWithRng } from '@/core/generation/rng';
import { stableHash } from '@/core/parsing/normalize';

interface OrderingViewProps {
  question: OrderingQuestion;
  selectedOrder: string[];
  checked: boolean;
  onChangeOrder: (next: string[]) => void;
}

export function OrderingView({
  question,
  selectedOrder,
  checked,
  onChangeOrder,
}: OrderingViewProps) {
  const { t } = useTranslation();

  const shuffledItems = useMemo(() => {
    const seed = parseInt(stableHash(question.id), 36) || 19;
    const shuffled = shuffleWithRng(question.items, createSeededRng(seed));
    // Ensure it isn't already in exact order when >= 2 items
    if (shuffled.length >= 2 && shuffled.every((item, i) => item === question.items[i])) {
      const copy = [...shuffled];
      const first = copy.shift();
      if (first !== undefined) copy.push(first);
      return copy;
    }
    return shuffled;
  }, [question.id, question.items]);

  const toggleItem = (item: string) => {
    if (checked) return;
    if (selectedOrder.includes(item)) {
      onChangeOrder(selectedOrder.filter((x) => x !== item));
    } else {
      onChangeOrder([...selectedOrder, item]);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg md:text-xl font-bold leading-[1.5] text-text" dir="auto">
          {question.prompt}
        </h2>
        <p className="text-xs font-medium text-muted">{t('lesson.orderingHint')}</p>
      </div>

      <div className="space-y-2.5">
        {shuffledItems.map((item) => {
          const chosenPosition = selectedOrder.indexOf(item);
          const isChosen = chosenPosition >= 0;
          const correctPosition = question.items.indexOf(item);
          const isPositionCorrect = isChosen && chosenPosition === correctPosition;

          let stateClass = 'bg-bg border-border hover:bg-surface text-text';
          if (checked) {
            stateClass = isPositionCorrect ? 'option-correct' : 'option-wrong';
          } else if (isChosen) {
            stateClass = 'option-selected';
          }

          return (
            <button
              key={item}
              type="button"
              disabled={checked}
              onClick={() => toggleItem(item)}
              className={[
                'w-full min-h-14 px-4 py-3 rounded-lg border-2 flex items-center gap-3 text-start transition-colors',
                'outline-none focus-visible:ring-4 focus-visible:ring-primary/50',
                stateClass,
              ].join(' ')}
            >
              <span className="w-7 h-7 shrink-0 rounded-lg border-2 border-current/35 flex items-center justify-center text-xs font-extrabold tabular-nums">
                {isChosen ? chosenPosition + 1 : '·'}
              </span>
              <span className="flex-1 text-sm md:text-base font-medium leading-[1.5]" dir="auto">
                {item}
              </span>
              {checked && isPositionCorrect && (
                <CheckCircle2 className="w-5 h-5 shrink-0" strokeWidth={2.5} />
              )}
              {checked && !isPositionCorrect && (
                <XCircle className="w-5 h-5 shrink-0" strokeWidth={2.5} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
