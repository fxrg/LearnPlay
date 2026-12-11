interface ProgressBarProps {
  total: number;
  completed: number;
  current: number;
}

/**
 * Segmented lesson progress bar — one segment per question (DESIGN.md §6).
 */
export function ProgressBar({ total, completed, current }: ProgressBarProps) {
  const count = Math.max(1, total);

  return (
    <div
      className="flex items-center gap-1 flex-1"
      role="progressbar"
      aria-valuenow={completed}
      aria-valuemin={0}
      aria-valuemax={count}
    >
      {Array.from({ length: count }).map((_, index) => {
        const isDone = index < completed;
        const isCurrent = index === current;
        return (
          <span
            key={index}
            className={[
              'h-2.5 flex-1 rounded-full transition-colors duration-200',
              isDone
                ? 'bg-success'
                : isCurrent
                  ? 'bg-highlight'
                  : 'bg-border',
            ].join(' ')}
          />
        );
      })}
    </div>
  );
}
