import type { Order, Venue } from '@/domain/types';
import { formatMoney, formatTimeHHMM } from '@/domain/formatters';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function buildTicketLines(order: Order, venue: Venue, locale = 'es-ES'): string[] {
  const money = (n: number) => formatMoney(n, venue.currency, venue.locale || locale);
  const where = order.table_label
    ? `Mesa ${order.table_label}`
    : order.order_type === 'pickup'
      ? 'Recogida'
      : 'Reparto';

  const lines: string[] = [
    venue.name,
    '--------------------------------',
    `${where}   ${formatTimeHHMM(order.created_at, locale, venue.timezone)}`,
  ];

  if (order.language && order.language !== venue.default_language) {
    lines.push(`Idioma cliente: ${order.language.toUpperCase()}`);
  }
  lines.push('--------------------------------');

  for (const item of order.items ?? []) {
    lines.push(`${item.quantity}x ${item.product_name}  ${money(item.unit_price * item.quantity)}`);
  }

  if (order.notes) {
    lines.push('--------------------------------');
    lines.push(`NOTA: ${order.notes}`);
  }

  lines.push('--------------------------------');
  const payLabel = order.payment_method === 'card' ? 'Tarjeta' : 'Efectivo';
  const paidLabel = order.payment_status === 'paid' ? ' (COBRADO)' : '';
  lines.push(`Pago: ${payLabel}${paidLabel}`);
  lines.push(`TOTAL: ${money(order.total)}`);

  return lines;
}

export function printOrderTicket(order: Order, venue: Venue, locale = 'es-ES'): void {
  if (typeof window === 'undefined') return;
  const text = buildTicketLines(order, venue, locale).join('\n');
  const win = window.open('', '_blank', 'width=340,height=520');
  if (!win) return;
  win.document.write(`<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<title>Comanda #${escapeHtml(order.id.slice(0, 6))}</title>
<style>
  body { margin: 0; padding: 12px; font: 13px/1.45 "Courier New", monospace; color: #000; }
  pre { margin: 0; white-space: pre-wrap; word-break: break-word; }
</style>
</head>
<body>
<pre>${escapeHtml(text)}</pre>
<script>window.onload = function(){ window.print(); window.close(); };</script>
</body>
</html>`);
  win.document.close();
}
