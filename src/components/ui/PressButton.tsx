import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';

export type PressButtonVariant =
  | 'primary'
  | 'highlight'
  | 'success'
  | 'danger'
  | 'boss'
  | 'surface';

interface PressButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PressButtonVariant;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<PressButtonVariant, string> = {
  primary: 'bg-primary text-white',
  highlight: 'bg-highlight text-ink',
  success: 'bg-success text-white',
  danger: 'bg-danger text-white',
  boss: 'bg-boss text-white border-2 border-primary',
  surface: 'bg-bg text-text border-2 border-border hover:bg-surface',
};

const VARIANT_EDGES: Record<PressButtonVariant, string> = {
  primary: '#32289A',
  highlight: '#D9AE12',
  success: '#095646',
  danger: '#8F2227',
  boss: '#4B3FD1',
  surface: 'rgb(var(--border))',
};

export function PressButton({
  variant = 'primary',
  fullWidth = false,
  disabled = false,
  className = '',
  style,
  children,
  type = 'button',
  ...rest
}: PressButtonProps) {
  const edgeStyle: CSSProperties = {
    ...style,
    ['--edge' as string]: VARIANT_EDGES[variant],
  };

  return (
    <button
      type={type}
      disabled={disabled}
      style={disabled ? style : edgeStyle}
      className={[
        'inline-flex items-center justify-center gap-2 min-h-12 px-5 py-2.5 rounded-xl text-base font-bold leading-[1.4]',
        'transition-all duration-75 select-none outline-none focus-visible:ring-4 focus-visible:ring-primary/50',
        fullWidth ? 'w-full' : '',
        disabled
          ? 'bg-border text-muted shadow-none cursor-not-allowed'
          : `${VARIANT_CLASSES[variant]} shadow-[0_4px_0_var(--edge)] active:translate-y-1 active:shadow-none`,
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
