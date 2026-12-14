import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--serf-primary,#1f6feb)] text-[var(--serf-on-primary,#ffffff)] border-transparent hover:opacity-95',
  secondary:
    'bg-[var(--serf-card,#ffffff)] text-[var(--serf-fg,#1c1b1a)] border-[var(--serf-line,#e3e0da)] hover:bg-black/5',
  danger:
    'bg-[var(--serf-card,#ffffff)] text-[#b42318] border-[var(--serf-line,#e3e0da)] hover:bg-red-50',
  ghost:
    'bg-transparent text-[var(--serf-fg,#1c1b1a)] border-transparent hover:bg-black/5',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-2.5 py-1.5 text-sm rounded-lg',
  md: 'px-3.5 py-2 text-sm font-medium rounded-lg',
  lg: 'px-4 py-3 text-base font-semibold rounded-xl',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex items-center justify-center gap-2 border transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...props}
    />
  );
}
