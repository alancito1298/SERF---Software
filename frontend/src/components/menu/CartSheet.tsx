'use client';

import type { MenuLanguage, PaymentMethod, Venue } from '@/domain/types';
import type { MenuDictionary } from '@/i18n/menu-dict';
import type { CartLine } from '@/stores/cart.store';
import { formatMoney, getLocalizedText } from '@/domain/formatters';
import { Modal } from '@/components/ui/Modal';

interface CartSheetProps {
  open: boolean;
  onClose: () => void;
  venue: Venue;
  lang: MenuLanguage;
  dict: MenuDictionary;
  lines: CartLine[];
  total: number;
  notes: string;
  paymentMethod: PaymentMethod;
  submitting: boolean;
  onNotesChange: (value: string) => void;
  onPaymentMethodChange: (value: PaymentMethod) => void;
  onIncrement: (productId: string) => void;
  onDecrement: (productId: string) => void;
  onSubmit: () => void;
}

export function CartSheet({
  open,
  onClose,
  venue,
  lang,
  dict,
  lines,
  total,
  notes,
  paymentMethod,
  submitting,
  onNotesChange,
  onPaymentMethodChange,
  onIncrement,
  onDecrement,
  onSubmit,
}: CartSheetProps) {
  const paymentOptions: Array<{ value: PaymentMethod; label: string }> = [];
  if (venue.accepts_cash) paymentOptions.push({ value: 'cash', label: dict.cash });
  if (venue.accepts_card && venue.stripe_charges_enabled) {
    paymentOptions.push({ value: 'card', label: dict.card });
  }

  return (
    <Modal open={open && lines.length > 0} onClose={onClose} title={dict.your} variant="sheet">
      <div className="divide-y divide-[var(--serf-line)]">
        {lines.map((line) => {
          const name = getLocalizedText(line.product.name_i18n, lang, venue.default_language);
          return (
            <div key={line.product.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1 text-sm font-medium">{name}</div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="−"
                  onClick={() => onDecrement(line.product.id)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[var(--serf-card)] text-base font-semibold text-[var(--serf-fg)]"
                >
                  −
                </button>
                <span className="w-5 text-center text-sm font-medium">{line.qty}</span>
                <button
                  type="button"
                  aria-label="+"
                  onClick={() => onIncrement(line.product.id)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[var(--serf-card)] text-base font-semibold text-[var(--serf-fg)]"
                >
                  +
                </button>
              </div>
              <div className="min-w-[64px] text-right text-sm font-semibold">
                {formatMoney(line.qty * line.product.price, venue.currency, venue.locale || lang)}
              </div>
            </div>
          );
        })}
      </div>

      <textarea
        rows={2}
        value={notes}
        onChange={(e) => onNotesChange(e.target.value)}
        placeholder={dict.notes}
        className="mt-3 w-full rounded-xl border border-[var(--serf-line)] bg-[var(--serf-card)] p-2.5 text-sm text-[var(--serf-fg)]"
      />

      {paymentOptions.length > 0 ? (
        <div className="mt-3">
          <p className="text-sm font-semibold">{dict.pay}</p>
          <div className="mt-1 space-y-1">
            {paymentOptions.map((opt) => (
              <label key={opt.value} className="flex cursor-pointer items-center gap-2.5 py-1.5 text-sm">
                <input
                  type="radio"
                  name="payment_method"
                  value={opt.value}
                  checked={paymentMethod === opt.value}
                  onChange={() => onPaymentMethodChange(opt.value)}
                  className="h-4 w-4 accent-[var(--serf-primary)]"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      ) : null}

      <div className="my-3 flex items-center justify-between text-lg font-bold">
        <span>{dict.total}</span>
        <span>{formatMoney(total, venue.currency, venue.locale || lang)}</span>
      </div>

      <button
        type="button"
        disabled={submitting || paymentOptions.length === 0}
        onClick={onSubmit}
        className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-[var(--serf-primary)] px-4 py-3.5 text-base font-semibold text-[var(--serf-on-primary)] hover:opacity-95 disabled:opacity-50"
      >
        <span>{submitting ? dict.sending : dict.send}</span>
        <span>{formatMoney(total, venue.currency, venue.locale || lang)}</span>
      </button>
    </Modal>
  );
}
