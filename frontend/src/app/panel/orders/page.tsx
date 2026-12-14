'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Order, OrderStatus } from '@/domain/types';
import { usePanel } from '@/components/panel/PanelProvider';
import {
  formatMoney,
  formatTimeHHMM,
  getLocalizedText,
  playNotificationBeep,
} from '@/domain/formatters';
import { printOrderTicket } from '@/domain/ticket-print';
import { createOrder, listOrders, updateOrder } from '@/services/orders.service';
import { listProducts } from '@/services/menu.service';
import { listTables } from '@/services/venue.service';
import { Card } from '@/components/ui/Card';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';

const STATUS_TONE: Record<OrderStatus, BadgeTone> = {
  awaiting_payment: 'neutral',
  new: 'warning',
  preparing: 'info',
  ready: 'success',
  served: 'neutral',
  cancelled: 'danger',
};

const NEXT_ACTION: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  new: { next: 'preparing', label: 'Preparar' },
  preparing: { next: 'ready', label: 'Listo' },
  ready: { next: 'served', label: 'Servido' },
};

export default function OrdersPage() {
  const { venue, dict, lang } = usePanel();
  const [orders, setOrders] = useState<Order[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [printMode, setPrintMode] = useState<'browser' | 'usb' | 'serial'>('browser');
  const [autoPrint, setAutoPrint] = useState(false);
  const [loading, setLoading] = useState(true);

  const locale = lang === 'en' ? 'en-US' : lang === 'it' ? 'it-IT' : 'es-ES';

  const reload = useCallback(async () => {
    if (!venue) return;
    const data = await listOrders(venue.id);
    setOrders(data);
    setLoading(false);
  }, [venue]);

  useEffect(() => {
    reload();
  }, [reload]);

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    await updateOrder(orderId, { status });
    await reload();
  };

  const handleMarkPaid = async (orderId: string) => {
    await updateOrder(orderId, { payment_status: 'paid' });
    await reload();
  };

  const handleCancel = async (orderId: string) => {
    if (!window.confirm('¿Cancelar este pedido?')) return;
    await updateOrder(orderId, { status: 'cancelled' });
    await reload();
  };

  const handleSimulateOrder = async () => {
    if (!venue) return;
    const [prods, tables] = await Promise.all([listProducts(venue.id), listTables(venue.id)]);
    const available = prods.filter((p) => p.available);
    if (available.length === 0) return;

    const pick = available[Math.floor(Math.random() * available.length)];
    const qty = Math.floor(Math.random() * 2) + 1;
    const table = tables.find((t) => t.active) ?? null;

    const created = await createOrder({
      venue_id: venue.id,
      table_code: table?.code ?? null,
      order_type: table ? 'dine_in' : 'pickup',
      payment_method: 'cash',
      notes: Math.random() > 0.6 ? 'Sin hielo / poco hecho' : null,
      language: venue.default_language,
      items: [
        {
          product_id: pick.id,
          product_name: getLocalizedText(pick.name_i18n, venue.default_language),
          unit_price: pick.price,
          quantity: qty,
        },
      ],
    });

    playNotificationBeep();
    if (autoPrint && printMode === 'browser') {
      printOrderTicket(created, venue, locale);
    }
    await reload();
  };

  if (!venue) return null;

  const activeOrders = orders.filter(
    (o) => o.status === 'new' || o.status === 'preparing' || o.status === 'ready',
  );
  const historyOrders = orders.filter(
    (o) => o.status === 'served' || o.status === 'cancelled',
  );
  const displayedOrders = showHistory ? historyOrders : activeOrders;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold">{dict.nav.orders}</h1>
          <Badge tone={activeOrders.length > 0 ? 'warning' : 'neutral'}>
            {activeOrders.length} activos
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={showHistory ? 'primary' : 'secondary'}
            onClick={() => setShowHistory((v) => !v)}
          >
            {showHistory ? `Ver activos (${activeOrders.length})` : `Historial (${historyOrders.length})`}
          </Button>
          <Button size="sm" variant="primary" onClick={handleSimulateOrder}>
            + Simular pedido
          </Button>
        </div>
      </div>

      {/* Barra de impresión de comandas */}
      <Card className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
        <span className="font-medium">Impresión de comandas:</span>
        <div className="w-48">
          <Select
            aria-label="Modo de impresión"
            value={printMode}
            onChange={(e) => setPrintMode(e.target.value as 'browser' | 'usb' | 'serial')}
          >
            <option value="browser">Navegador (PDF / Ticket)</option>
            <option value="usb">Impresora USB (ESC/POS)</option>
            <option value="serial">Impresora Serie / Bluetooth</option>
          </Select>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--serf-mut)]">
          <input
            type="checkbox"
            checked={autoPrint}
            onChange={(e) => setAutoPrint(e.target.checked)}
            className="h-4 w-4 accent-[var(--serf-primary)]"
          />
          Imprimir automáticamente al recibir pedido
        </label>
        {printMode !== 'browser' ? (
          <span className="text-xs text-[var(--serf-mut)]">
            (Modo ESC/POS disponible en Chrome/Edge con impresora térmica conectada)
          </span>
        ) : null}
      </Card>

      {loading ? (
        <p className="py-10 text-center text-sm text-[var(--serf-mut)]">Cargando pedidos…</p>
      ) : displayedOrders.length === 0 ? (
        <Card className="py-12 text-center text-sm text-[var(--serf-mut)]">
          {showHistory
            ? 'No hay pedidos en el historial.'
            : 'No hay pedidos activos. Cuando llegue uno sonará un aviso.'}
        </Card>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {displayedOrders.map((order) => {
            const nextAction = NEXT_ACTION[order.status];
            const where = order.table_label
              ? `${dict.common.table} ${order.table_label}`
              : order.order_type === 'pickup'
                ? 'Recogida'
                : 'Reparto';

            return (
              <Card key={order.id} className="flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold">{where}</h2>
                      <p className="text-xs text-[var(--serf-mut)]">
                        {formatTimeHHMM(order.created_at, locale, venue.timezone)} ·{' '}
                        {order.payment_method === 'card' ? dict.common.card : dict.common.cash}
                      </p>
                    </div>
                    <Badge tone={STATUS_TONE[order.status]}>
                      {dict.orderStatus[order.status]}
                    </Badge>
                  </div>

                  {order.language && order.language !== venue.default_language ? (
                    <p className="rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-900">
                      Cliente en {order.language.toUpperCase()}
                    </p>
                  ) : null}

                  <ul className="divide-y divide-[var(--serf-line)] border-y border-[var(--serf-line)] py-1 text-sm">
                    {(order.items ?? []).map((item) => (
                      <li key={item.id} className="flex items-center justify-between py-1">
                        <span>
                          <strong>{item.quantity}×</strong> {item.product_name}
                        </span>
                        <span className="text-xs text-[var(--serf-mut)]">
                          {formatMoney(
                            item.unit_price * item.quantity,
                            venue.currency,
                            venue.locale || locale,
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {order.notes ? (
                    <p className="rounded-lg bg-[var(--serf-bg)] px-2.5 py-1.5 text-xs">
                      <strong>{dict.common.note}:</strong> {order.notes}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span>Total</span>
                    <div className="flex items-center gap-2">
                      {order.payment_status === 'paid' ? (
                        <Badge tone="success">{dict.common.paid}</Badge>
                      ) : null}
                      <span>{formatMoney(order.total, venue.currency, venue.locale || locale)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {nextAction ? (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleStatusChange(order.id, nextAction.next)}
                      >
                        {nextAction.label}
                      </Button>
                    ) : null}

                    {order.payment_status !== 'paid' && order.status !== 'cancelled' ? (
                      <Button size="sm" onClick={() => handleMarkPaid(order.id)}>
                        Marcar cobrado
                      </Button>
                    ) : null}

                    <Button
                      size="sm"
                      onClick={() => printOrderTicket(order, venue, locale)}
                    >
                      Imprimir
                    </Button>

                    {order.status !== 'served' && order.status !== 'cancelled' ? (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleCancel(order.id)}
                      >
                        {dict.common.cancel}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
