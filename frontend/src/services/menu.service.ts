import type { Category, Product } from '@/domain/types';
import { createId, readMockDb, writeMockDb } from '@/services/mock-db';

export async function listCategories(venueId: string): Promise<Category[]> {
  return readMockDb()
    .categories.filter((c) => c.venue_id === venueId && c.active)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export async function upsertCategory(
  venueId: string,
  input: Partial<Category> & Pick<Category, 'name_i18n'>,
): Promise<Category> {
  const db = readMockDb();
  if (input.id) {
    const idx = db.categories.findIndex((c) => c.id === input.id && c.venue_id === venueId);
    if (idx !== -1) {
      db.categories[idx] = { ...db.categories[idx], ...input };
      writeMockDb(db);
      return db.categories[idx];
    }
  }
  const nextOrder =
    db.categories.filter((c) => c.venue_id === venueId).reduce((m, c) => Math.max(m, c.sort_order), 0) + 1;
  const created: Category = {
    id: createId(),
    venue_id: venueId,
    name_i18n: input.name_i18n,
    sort_order: input.sort_order ?? nextOrder,
    active: input.active ?? true,
  };
  db.categories.push(created);
  writeMockDb(db);
  return created;
}

export async function deleteCategory(venueId: string, categoryId: string): Promise<void> {
  const db = readMockDb();
  db.categories = db.categories.filter((c) => !(c.id === categoryId && c.venue_id === venueId));
  db.products = db.products.map((p) =>
    p.venue_id === venueId && p.category_id === categoryId ? { ...p, category_id: null } : p,
  );
  writeMockDb(db);
}

export async function listProducts(venueId: string): Promise<Product[]> {
  return readMockDb()
    .products.filter((p) => p.venue_id === venueId && p.active)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export async function upsertProduct(
  venueId: string,
  input: Partial<Product> & Pick<Product, 'name_i18n' | 'price'>,
): Promise<Product> {
  const db = readMockDb();
  if (input.id) {
    const idx = db.products.findIndex((p) => p.id === input.id && p.venue_id === venueId);
    if (idx !== -1) {
      db.products[idx] = { ...db.products[idx], ...input };
      writeMockDb(db);
      return db.products[idx];
    }
  }
  const nextOrder =
    db.products.filter((p) => p.venue_id === venueId).reduce((m, p) => Math.max(m, p.sort_order), 0) + 1;
  const created: Product = {
    id: createId(),
    venue_id: venueId,
    category_id: input.category_id ?? null,
    name_i18n: input.name_i18n,
    description_i18n: input.description_i18n ?? {},
    price: input.price,
    image_url: input.image_url ?? null,
    allergens: input.allergens ?? [],
    traces: input.traces ?? [],
    allergen_info: input.allergen_info ?? false,
    available: input.available ?? true,
    active: input.active ?? true,
    sort_order: input.sort_order ?? nextOrder,
  };
  db.products.push(created);
  writeMockDb(db);
  return created;
}

export async function deleteProduct(venueId: string, productId: string): Promise<void> {
  const db = readMockDb();
  db.products = db.products.filter((p) => !(p.id === productId && p.venue_id === venueId));
  writeMockDb(db);
}

export async function toggleProductAvailable(
  venueId: string,
  productId: string,
  available: boolean,
): Promise<void> {
  const db = readMockDb();
  const target = db.products.find((p) => p.id === productId && p.venue_id === venueId);
  if (target) {
    target.available = available;
    writeMockDb(db);
  }
}
