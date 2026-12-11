import { motion } from 'motion/react';

export type MascotState = 'idle' | 'happy' | 'sad' | 'celebrate';

interface BookmarkMascotProps {
  state: MascotState;
  size?: number;
}

/**
 * Original SlideQuest / LearnPlay mascot: a reactive bookmark ribbon with a face (DESIGN.md §7).
 */
export function BookmarkMascot({ state, size = 80 }: BookmarkMascotProps) {
  const ribbonFill =
    state === 'celebrate'
      ? '#FFD84D'
      : state === 'happy'
        ? '#0E7C66'
        : state === 'sad'
          ? '#5E5A7A'
          : '#4B3FD1';

  const inkColor = state === 'celebrate' ? '#1D1A39' : '#FBFBFE';

  const animateProps =
    state === 'celebrate'
      ? { y: [0, -8, 0], rotate: [0, -5, 5, 0], scale: [1, 1.07, 1] }
      : state === 'happy'
        ? { y: [0, -6, 0], scale: [1, 1.05, 1] }
        : state === 'sad'
          ? { x: [-6, 6, -4, 4, 0], rotate: [0, -4, 4, 0] }
          : { y: 0, x: 0, rotate: 0, scale: 1 };

  return (
    <div
      style={{ width: size, height: size }}
      className="relative shrink-0 flex items-center justify-center"
      aria-hidden="true"
    >
      {state === 'celebrate' && (
        <motion.div
          initial={{ opacity: 0.4, scale: 0.85 }}
          animate={{ opacity: [0.35, 0.75, 0.35], scale: [0.95, 1.15, 0.95] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-full bg-flame/30 blur-md"
        />
      )}

      <motion.div
        animate={animateProps}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-10 flex items-center justify-center"
      >
        <svg viewBox="0 0 80 80" width={size} height={size} fill="none">
          {/* Stacked shadow */}
          <path
            d="M22 10H62C64.2 10 66 11.8 66 14V70L42 57L18 70V14C18 11.8 19.8 10 22 10Z"
            fill="#1D1A39"
            opacity="0.18"
            transform="translate(3, 4)"
          />
          {/* Main bookmark ribbon */}
          <path
            d="M20 8H60C62.2 8 64 9.8 64 12V68L40 55L16 68V12C16 9.8 17.8 8 20 8Z"
            fill={ribbonFill}
            stroke="#1D1A39"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Highlighter top stitch */}
          <rect
            x="24"
            y="15"
            width="32"
            height="4"
            rx="2"
            fill="#FFD84D"
            opacity={state === 'celebrate' ? 0.5 : 0.9}
          />

          {/* Eyes */}
          {state === 'celebrate' ? (
            <>
              <path
                d="M27 32L31 28L35 32"
                stroke={inkColor}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M45 32L49 28L53 32"
                stroke={inkColor}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          ) : state === 'sad' ? (
            <>
              <circle cx="31" cy="33" r="3" fill={inkColor} />
              <circle cx="49" cy="33" r="3" fill={inkColor} />
              <path d="M27 27L34 29" stroke={inkColor} strokeWidth="2.5" strokeLinecap="round" />
              <path d="M53 27L46 29" stroke={inkColor} strokeWidth="2.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="31" cy="32" r="3.2" fill={inkColor} />
              <circle cx="49" cy="32" r="3.2" fill={inkColor} />
            </>
          )}

          {/* Mouth */}
          {state === 'happy' || state === 'celebrate' ? (
            <path
              d="M33 41C35.5 46 44.5 46 47 41"
              stroke={inkColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
          ) : state === 'sad' ? (
            <path
              d="M34 45C36.5 41.5 43.5 41.5 46 45"
              stroke={inkColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M35 42C37.5 44.5 42.5 44.5 45 42"
              stroke={inkColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
        </svg>
      </motion.div>
    </div>
  );
}
