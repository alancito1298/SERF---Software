'use client';

import { useEffect, useState } from 'react';
import type { Order, OrderStatus } from '@/domain/types';
import type { MenuDictionary } from '@/i18n/menu-dict';
import { getOrderById, updateOrder } from '@/services/orders.service';
import { Modal } from '@/components/ui/Modal';

interface OrderStatusSheetProps {
  orderId: string | null;
  dict: MenuDictionary;
  onClose: () => void;
}

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  awaiting_payment: 'new',
  new: 'preparing',
  preparing: 'ready',
  ready: 'served',
};

export function OrderStatusSheet({ orderId, dict, onClose }: OrderStatusSheetProps) {
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    const poll = async () => {
      const data = await getOrderById(orderId);
      if (active) setOrder(data);
    };
    poll();
    const timer = window.setInterval(poll, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [orderId]);

  const statusText = !order
    ? '…'
    : order.status === 'awaiting_payment'
      ? dict.stAwait
      : dict.st[order.status] ?? order.status;

  const handleSimulatePay = async () => {
    if (!orderId) return;
    const updated = await updateOrder(orderId, { status: 'new', payment_status: 'paid' });
    setOrder(updated);
  };

  const handleAdvanceDemo = async () => {
    if (!order || !orderId) return;
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    const updated = await updateOrder(orderId, {
      status: next,
      payment_status: order.status === 'awaiting_payment' ? 'paid' : order.payment_status,
    });
    setOrder(updated);
  };

  return (
    <Modal open={Boolean(orderId)} onClose={onClose} title={dict.sent} variant="sheet">
      <div className="space-y-4">
        <div className="rounded-xl bg-[var(--serf-card)] px-4 py-4 text-center">
          <div className="text-2xl font-bold">{statusText}</div>
          {order ? (
            <p className="mt-1 text-xs text-[var(--serf-mut)]">
              #{order.id.slice(0, 8)}
            </p>
          ) : null}
        </div>

        {order?.status === 'awaiting_payment' ? (
          <button
            type="button"
            onClick={handleSimulatePay}
            className="w-full cursor-pointer rounded-xl bg-[var(--serf-primary)] px-4 py-3.5 text-base font-semibold text-[var(--serf-on-primary)]"
          >
            {dict.payRetry} (Demo)
          </button>
        ) : null}

        {order && NEXT_STATUS[order.status] && order.status !== 'awaiting_payment' ? (
          <button
            type="button"
            onClick={handleAdvanceDemo}
            className="w-full cursor-pointer rounded-xl border border-[var(--serf-line)] bg-[var(--serf-card)] px-4 py-2.5 text-sm font-medium text-[var(--serf-fg)]"
          >
            Simular avance de cocina → {dict.st[NEXT_STATUS[order.status] as Exclude<OrderStatus, 'awaiting_payment'>]}
          </button>
        ) : null}

        <button
          type="button"
          onClick={onClose}
          className="w-full cursor-pointer rounded-xl bg-[var(--serf-primary)] px-4 py-3.5 text-base font-semibold text-[var(--serf-on-primary)]"
        >
          {dict.another}
        </button>
      </div>
    </Modal>
  );
}
