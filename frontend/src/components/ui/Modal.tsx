'use client';

import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  variant?: 'dialog' | 'sheet';
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  variant = 'dialog',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isSheet = variant === 'sheet';

  return (
    <div
      className={[
        'fixed inset-0 z-50 flex bg-black/45',
        isSheet ? 'items-end justify-center' : 'items-center justify-center p-3',
      ].join(' ')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={[
          'w-full overflow-auto bg-[var(--serf-bg,#ffffff)] text-[var(--serf-fg,#1c1b1a)] shadow-xl',
          isSheet
            ? 'max-w-[640px] max-h-[90vh] rounded-t-2xl px-4 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]'
            : 'max-w-[460px] max-h-[92vh] rounded-2xl p-5',
        ].join(' ')}
      >
        {title ? <h3 className="mb-3 text-lg font-semibold">{title}</h3> : null}
        {children}
      </div>
    </div>
  );
}
