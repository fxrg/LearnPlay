import { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { MatchingQuestion } from '@/types/curriculum';
import { createSeededRng, shuffleWithRng } from '@/core/generation/rng';
import { stableHash } from '@/core/parsing/normalize';

interface MatchingViewProps {
  question: MatchingQuestion;
  checked: boolean;
  onComplete: (hadMistake: boolean) => void;
}

export function MatchingView({ question, checked, onComplete }: MatchingViewProps) {
  const { t } = useTranslation();

  const shuffledDefs = useMemo(() => {
    const seed = parseInt(stableHash(question.id), 36) || 7;
    return shuffleWithRng(
      question.pairs.map((p, idx) => ({ idx, definition: p.definition })),
      createSeededRng(seed),
    );
  }, [question.id, question.pairs]);

  const [selectedTermIdx, setSelectedTermIdx] = useState<number | null>(null);
  const [matchedIndices, setMatchedIndices] = useState<number[]>([]);
  const [wrongFlash, setWrongFlash] = useState<{ term: number; def: number } | null>(null);
  const [hadMistake, setHadMistake] = useState(false);

  const handleTermTap = (idx: number) => {
    if (checked || matchedIndices.includes(idx)) return;
    setSelectedTermIdx(idx === selectedTermIdx ? null : idx);
  };

  const handleDefTap = (defPairIdx: number) => {
    if (checked || matchedIndices.includes(defPairIdx) || selectedTermIdx === null) return;

    if (selectedTermIdx === defPairIdx) {
      const nextMatched = [...matchedIndices, defPairIdx];
      setMatchedIndices(nextMatched);
      setSelectedTermIdx(null);
      if (nextMatched.length === question.pairs.length) {
        onComplete(hadMistake);
      }
    } else {
      setHadMistake(true);
      setWrongFlash({ term: selectedTermIdx, def: defPairIdx });
      window.setTimeout(() => {
        setWrongFlash(null);
        setSelectedTermIdx(null);
      }, 450);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg md:text-xl font-bold leading-[1.5] text-text" dir="auto">
          {question.prompt}
        </h2>
        <p className="text-xs font-medium text-muted">{t('lesson.matchingHint')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Terms column */}
        <div className="space-y-2">
          {question.pairs.map((pair, idx) => {
            const isMatched = matchedIndices.includes(idx);
            const isSelected = selectedTermIdx === idx;
            const isWrong = wrongFlash?.term === idx;

            const cls = isMatched
              ? 'option-correct opacity-75'
              : isWrong
                ? 'option-wrong'
                : isSelected
                  ? 'option-selected'
                  : 'bg-bg border-border hover:bg-surface text-text';

            return (
              <button
                key={pair.term}
                type="button"
                disabled={isMatched || checked}
                onClick={() => handleTermTap(idx)}
                className={`w-full min-h-14 px-3.5 py-2.5 rounded-lg border-2 flex items-center justify-between gap-2 text-start font-bold text-sm transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/50 ${cls}`}
              >
                <span dir="auto">{pair.term}</span>
                {isMatched && <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>

        {/* Definitions column */}
        <div className="space-y-2">
          {shuffledDefs.map(({ idx, definition }) => {
            const isMatched = matchedIndices.includes(idx);
            const isWrong = wrongFlash?.def === idx;

            const cls = isMatched
              ? 'option-correct opacity-75'
              : isWrong
                ? 'option-wrong'
                : 'bg-bg border-border hover:bg-surface text-text';

            return (
              <button
                key={idx}
                type="button"
                disabled={isMatched || checked || selectedTermIdx === null}
                onClick={() => handleDefTap(idx)}
                className={`w-full min-h-14 px-3.5 py-2.5 rounded-lg border-2 flex items-center justify-between gap-2 text-start font-medium text-xs md:text-sm leading-snug transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/50 ${cls}`}
              >
                <span dir="auto">{definition}</span>
                {isMatched && <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
