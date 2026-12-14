import type { Venue, VenueTable } from '@/domain/types';
import { createId, readMockDb, writeMockDb } from '@/services/mock-db';

export async function listVenues(): Promise<Venue[]> {
  return readMockDb().venues.filter((v) => v.active);
}

export async function getVenueBySlug(slug: string): Promise<Venue | null> {
  const db = readMockDb();
  return db.venues.find((v) => v.slug === slug && v.active) ?? null;
}

export async function getVenueById(venueId: string): Promise<Venue | null> {
  const db = readMockDb();
  return db.venues.find((v) => v.id === venueId) ?? null;
}

export async function createVenue(input: { name: string; slug: string }): Promise<Venue> {
  const db = readMockDb();
  if (db.venues.some((v) => v.slug === input.slug)) {
    throw new Error('Ese enlace ya está en uso. Prueba con otro.');
  }
  const venue: Venue = {
    id: createId(),
    slug: input.slug,
    name: input.name.trim(),
    default_language: 'es',
    languages: ['es', 'en'],
    currency: 'EUR',
    theme: {
      primary: '#1f6feb',
      background: '#ffffff',
      text: '#1c1b1a',
      font: 'sans',
      logo: null,
      cover: null,
    },
    accepts_cash: true,
    accepts_card: false,
    accepts_remote_orders: false,
    accepts_reservations: false,
    reservation_capacity: null,
    active: true,
    country: 'ES',
    timezone: 'Europe/Madrid',
    locale: 'es-ES',
    stripe_charges_enabled: false,
    created_at: new Date().toISOString(),
  };
  db.venues.push(venue);
  writeMockDb(db);
  return venue;
}

export async function updateVenue(
  venueId: string,
  patch: Partial<Omit<Venue, 'id' | 'created_at'>>,
): Promise<Venue> {
  const db = readMockDb();
  const idx = db.venues.findIndex((v) => v.id === venueId);
  if (idx === -1) throw new Error('Local no encontrado');
  db.venues[idx] = {
    ...db.venues[idx],
    ...patch,
    theme: patch.theme ? { ...db.venues[idx].theme, ...patch.theme } : db.venues[idx].theme,
  };
  writeMockDb(db);
  return db.venues[idx];
}

export async function getTableByCode(
  venueId: string,
  code: string,
): Promise<VenueTable | null> {
  const db = readMockDb();
  return db.tables.find((t) => t.venue_id === venueId && t.code === code && t.active) ?? null;
}

export async function listTables(venueId: string): Promise<VenueTable[]> {
  return readMockDb().tables.filter((t) => t.venue_id === venueId);
}

export async function createTables(venueId: string, labels: string[]): Promise<VenueTable[]> {
  const db = readMockDb();
  const existing = new Set(
    db.tables.filter((t) => t.venue_id === venueId).map((t) => t.label.toLowerCase()),
  );
  const created: VenueTable[] = [];
  for (const raw of labels) {
    const label = raw.trim();
    if (!label || existing.has(label.toLowerCase())) continue;
    const table: VenueTable = {
      id: createId(),
      venue_id: venueId,
      label,
      code: createId(),
      active: true,
    };
    db.tables.push(table);
    created.push(table);
    existing.add(label.toLowerCase());
  }
  writeMockDb(db);
  return created;
}

export async function toggleTableActive(tableId: string, active: boolean): Promise<void> {
  const db = readMockDb();
  const target = db.tables.find((t) => t.id === tableId);
  if (target) {
    target.active = active;
    writeMockDb(db);
  }
}
