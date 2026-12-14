import type {
  MenuLanguage,
  Order,
  OrderItem,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
} from '@/domain/types';
import { createId, readMockDb, writeMockDb } from '@/services/mock-db';

export interface CreateOrderInput {
  venue_id: string;
  table_code?: string | null;
  order_type: OrderType;
  payment_method: PaymentMethod;
  notes?: string | null;
  language: MenuLanguage;
  items: Array<{
    product_id: string;
    product_name: string;
    unit_price: number;
    quantity: number;
  }>;
}

export async function listOrders(venueId: string): Promise<Order[]> {
  const db = readMockDb();
  return db.orders
    .filter((o) => o.venue_id === venueId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((o) => ({
      ...o,
      items: db.order_items.filter((i) => i.order_id === o.id),
    }));
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  const db = readMockDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return null;
  return {
    ...order,
    items: db.order_items.filter((i) => i.order_id === order.id),
  };
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const db = readMockDb();
  const table = input.table_code
    ? db.tables.find((t) => t.venue_id === input.venue_id && t.code === input.table_code)
    : null;
  const orderId = createId();
  const total = input.items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);

  const order: Order = {
    id: orderId,
    venue_id: input.venue_id,
    table_id: table?.id ?? null,
    table_label: table?.label ?? null,
    order_type: input.order_type,
    status: input.payment_method === 'card' ? 'awaiting_payment' : 'new',
    payment_method: input.payment_method,
    payment_status: 'pending',
    notes: input.notes?.trim() || null,
    language: input.language,
    total,
    stock_deducted: false,
    created_at: new Date().toISOString(),
  };

  const orderItems: OrderItem[] = input.items.map((item) => ({
    id: createId(),
    order_id: orderId,
    product_id: item.product_id,
    product_name: item.product_name,
    unit_price: item.unit_price,
    quantity: item.quantity,
  }));

  db.orders.unshift(order);
  db.order_items.push(...orderItems);
  writeMockDb(db);

  return { ...order, items: orderItems };
}

export async function updateOrder(
  orderId: string,
  patch: Partial<{ status: OrderStatus; payment_status: PaymentStatus }>,
): Promise<Order | null> {
  const db = readMockDb();
  const target = db.orders.find((o) => o.id === orderId);
  if (!target) return null;

  Object.assign(target, patch);

  // Descuento de stock simulado al pasar a "served"
  if (patch.status === 'served' && !target.stock_deducted) {
    const items = db.order_items.filter((i) => i.order_id === orderId);
    for (const item of items) {
      if (!item.product_id) continue;
      const recipe = db.product_ingredients.filter((r) => r.product_id === item.product_id);
      for (const ing of recipe) {
        const inv = db.inventory_items.find((x) => x.id === ing.inventory_item_id);
        if (inv) {
          inv.stock = Math.max(0, Number((inv.stock - ing.quantity * item.quantity).toFixed(3)));
        }
      }
    }
    target.stock_deducted = true;
  }

  writeMockDb(db);
  return {
    ...target,
    items: db.order_items.filter((i) => i.order_id === target.id),
  };
}
