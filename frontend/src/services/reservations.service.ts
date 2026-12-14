import type { Reservation, ReservationStatus } from '@/domain/types';
import { createId, readMockDb, writeMockDb } from '@/services/mock-db';

export interface CreateReservationInput {
  venue_id: string;
  customer_name: string;
  customer_phone: string;
  party_size: number;
  reserved_at: string;
  notes?: string | null;
}

export async function listReservations(venueId: string): Promise<Reservation[]> {
  return readMockDb()
    .reservations.filter((r) => r.venue_id === venueId)
    .sort((a, b) => a.reserved_at.localeCompare(b.reserved_at));
}

export async function createReservation(input: CreateReservationInput): Promise<Reservation> {
  const db = readMockDb();
  const created: Reservation = {
    id: createId(),
    venue_id: input.venue_id,
    customer_name: input.customer_name.trim(),
    customer_phone: input.customer_phone.trim(),
    party_size: input.party_size,
    reserved_at: input.reserved_at,
    status: 'pending',
    notes: input.notes?.trim() || null,
    created_at: new Date().toISOString(),
  };
  db.reservations.push(created);
  writeMockDb(db);
  return created;
}

export async function updateReservationStatus(
  reservationId: string,
  status: ReservationStatus,
): Promise<void> {
  const db = readMockDb();
  const target = db.reservations.find((r) => r.id === reservationId);
  if (target) {
    target.status = status;
    writeMockDb(db);
  }
}
