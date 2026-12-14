import type { InventoryItem, ProductIngredient } from '@/domain/types';
import { createId, readMockDb, writeMockDb } from '@/services/mock-db';

export async function listInventory(venueId: string): Promise<InventoryItem[]> {
  return readMockDb()
    .inventory_items.filter((i) => i.venue_id === venueId)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function upsertInventoryItem(
  venueId: string,
  input: Partial<InventoryItem> & Pick<InventoryItem, 'name' | 'unit' | 'stock' | 'min_stock'>,
): Promise<InventoryItem> {
  const db = readMockDb();
  if (input.id) {
    const idx = db.inventory_items.findIndex((i) => i.id === input.id && i.venue_id === venueId);
    if (idx !== -1) {
      db.inventory_items[idx] = { ...db.inventory_items[idx], ...input };
      writeMockDb(db);
      return db.inventory_items[idx];
    }
  }
  const created: InventoryItem = {
    id: createId(),
    venue_id: venueId,
    name: input.name.trim(),
    unit: input.unit.trim() || 'ud',
    stock: input.stock,
    min_stock: input.min_stock,
  };
  db.inventory_items.push(created);
  writeMockDb(db);
  return created;
}

export async function adjustInventoryStock(
  itemId: string,
  newStock: number,
): Promise<void> {
  const db = readMockDb();
  const target = db.inventory_items.find((i) => i.id === itemId);
  if (target) {
    target.stock = Math.max(0, Number(newStock.toFixed(3)));
    writeMockDb(db);
  }
}

export async function listProductIngredients(productId: string): Promise<ProductIngredient[]> {
  return readMockDb().product_ingredients.filter((r) => r.product_id === productId);
}

export async function setProductIngredients(
  productId: string,
  ingredients: Array<{ inventory_item_id: string; quantity: number }>,
): Promise<void> {
  const db = readMockDb();
  db.product_ingredients = db.product_ingredients.filter((r) => r.product_id !== productId);
  db.product_ingredients.push(
    ...ingredients.map((i) => ({
      product_id: productId,
      inventory_item_id: i.inventory_item_id,
      quantity: i.quantity,
    })),
  );
  writeMockDb(db);
}
