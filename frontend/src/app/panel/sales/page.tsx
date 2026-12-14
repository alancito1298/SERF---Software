'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Order } from '@/domain/types';
import { formatMoney } from '@/domain/formatters';
import { listOrders } from '@/services/orders.service';
import { usePanel } from '@/components/panel/PanelProvider';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function SalesPage() {
  const { venue, dict, lang } = usePanel();
  const [orders, setOrders] = useState<Order[]>([]);
  const [rangeDays, setRangeDays] = useState<1 | 7 | 30>(30);

  const locale = lang === 'en' ? 'en-US' : lang === 'it' ? 'it-IT' : 'es-ES';

  useEffect(() => {
    if (!venue) return;
    listOrders(venue.id).then(setOrders);
  }, [venue]);

  const filtered = useMemo(() => {
    const cutoff = Date.now() - rangeDays * 24 * 60 * 60 * 1000;
    return orders.filter(
      (o) => o.status !== 'cancelled' && new Date(o.created_at).getTime() >= cutoff,
    );
  }, [orders, rangeDays]);

  const stats = useMemo(() => {
    const totalSales = filtered.reduce((sum, o) => sum + o.total, 0);
    const orderCount = filtered.length;
    const avgTicket = orderCount > 0 ? totalSales / orderCount : 0;
    const cardTotal = filtered
      .filter((o) => o.payment_method === 'card')
      .reduce((sum, o) => sum + o.total, 0);
    const cashTotal = totalSales - cardTotal;

    const productMap = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const order of filtered) {
      for (const item of order.items ?? []) {
        const cur = productMap.get(item.product_name) ?? {
          name: item.product_name,
          qty: 0,
          revenue: 0,
        };
        cur.qty += item.quantity;
        cur.revenue += item.unit_price * item.quantity;
        productMap.set(item.product_name, cur);
      }
    }
    const topProducts = [...productMap.values()].sort((a, b) => b.revenue - a.revenue);

    return { totalSales, orderCount, avgTicket, cardTotal, cashTotal, topProducts };
  }, [filtered]);

  if (!venue) return null;

  const money = (n: number) => formatMoney(n, venue.currency, venue.locale || locale);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{dict.nav.sales}</h1>
        <div className="flex gap-1.5">
          {([1, 7, 30] as const).map((days) => (
            <Button
              key={days}
              size="sm"
              variant={rangeDays === days ? 'primary' : 'secondary'}
              onClick={() => setRangeDays(days)}
            >
              {days === 1 ? 'Hoy' : `${days} días`}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs text-[var(--serf-mut)]">Ventas totales</p>
          <p className="mt-1 text-2xl font-bold">{money(stats.totalSales)}</p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--serf-mut)]">Pedidos</p>
          <p className="mt-1 text-2xl font-bold">{stats.orderCount}</p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--serf-mut)]">Ticket medio</p>
          <p className="mt-1 text-2xl font-bold">{money(stats.avgTicket)}</p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--serf-mut)]">Efectivo / Tarjeta</p>
          <p className="mt-1 text-sm font-semibold">
            {money(stats.cashTotal)} / {money(stats.cardTotal)}
          </p>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="text-base font-bold">Productos más vendidos</h2>
        {stats.topProducts.length === 0 ? (
          <p className="py-4 text-sm text-[var(--serf-mut)]">
            No hay ventas registradas en este periodo.
          </p>
        ) : (
          <div className="divide-y divide-[var(--serf-line)]">
            {stats.topProducts.map((p) => (
              <div key={p.name} className="flex items-center justify-between py-2 text-sm">
                <span>
                  <strong>{p.qty}×</strong> {p.name}
                </span>
                <span className="font-semibold">{money(p.revenue)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
