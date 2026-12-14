import type { HTMLAttributes } from 'react';

export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={[
        'rounded-xl border border-[var(--serf-line,#e3e0da)] bg-[var(--serf-card,#ffffff)] p-4',
        className,
      ].join(' ')}
      {...props}
    />
  );
}
