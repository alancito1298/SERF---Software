'use client';

import type { MenuLanguage, Venue } from '@/domain/types';
import type { MenuDictionary } from '@/i18n/menu-dict';
import { formatMoney } from '@/domain/formatters';

interface CartBarProps {
  count: number;
  total: number;
  venue: Venue;
  lang: MenuLanguage;
  dict: MenuDictionary;
  onOpen: () => void;
}

export function CartBar({ count, total, venue, lang, dict, onOpen }: CartBarProps) {
  if (count <= 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--serf-line)] bg-[var(--serf-bg)] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={onOpen}
        className="mx-auto flex w-full max-w-[640px] cursor-pointer items-center justify-between rounded-xl bg-[var(--serf-primary)] px-4 py-3.5 text-base font-semibold text-[var(--serf-on-primary)] hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--serf-fg)]"
      >
        <span>
          {dict.cart} ({count})
        </span>
        <span>{formatMoney(total, venue.currency, venue.locale || lang)}</span>
      </button>
    </div>
  );
}
