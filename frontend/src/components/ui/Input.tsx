import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const BASE_FIELD =
  'w-full rounded-lg border border-[var(--serf-line,#e3e0da)] bg-[var(--serf-card,#ffffff)] px-3 py-2 text-sm text-[var(--serf-fg,#1c1b1a)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-900';

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${BASE_FIELD} ${className}`} {...props} />;
}

export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${BASE_FIELD} ${className}`} {...props} />;
}

export function Textarea({
  className = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${BASE_FIELD} ${className}`} {...props} />;
}
