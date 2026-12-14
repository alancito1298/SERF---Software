'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Reservation, ReservationStatus } from '@/domain/types';
import { usePanel } from '@/components/panel/PanelProvider';
import { wallToISO } from '@/domain/formatters';
import {
  createReservation,
  listReservations,
  updateReservationStatus,
} from '@/services/reservations.service';
import { Card } from '@/components/ui/Card';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

const RES_TONE: Record<ReservationStatus, BadgeTone> = {
  pending: 'warning',
  confirmed: 'success',
  completed: 'neutral',
  cancelled: 'danger',
};

const RES_LABEL: Record<ReservationStatus, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  completed: 'Completada',
  cancelled: 'Cancelada',
};

export default function ReservationsPage() {
  const { venue, dict, lang } = usePanel();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const todayLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [guests, setGuests] = useState('2');
  const [date, setDate] = useState(todayLocal);
  const [time, setTime] = useState('20:30');
  const [notes, setNotes] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);

  const locale = lang === 'en' ? 'en-US' : lang === 'it' ? 'it-IT' : 'es-ES';

  const reload = useCallback(async () => {
    if (!venue) return;
    const data = await listReservations(venue.id);
    setReservations(data);
    setLoading(false);
  }, [venue]);

  useEffect(() => {
    reload();
  }, [reload]);

  const handleStatus = async (id: string, status: ReservationStatus) => {
    await updateReservationStatus(id, status);
    await reload();
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!venue) return;
    const partySize = parseInt(guests, 10);
    if (!name.trim() || !phone.trim() || !date || !time || !(partySize >= 1)) {
      setFormErr('Completa nombre, teléfono, personas, fecha y hora.');
      return;
    }
    setFormErr(null);
    await createReservation({
      venue_id: venue.id,
      customer_name: name,
      customer_phone: phone,
      party_size: Math.min(30, partySize),
      reserved_at: wallToISO(date, time, venue.timezone || 'Europe/Madrid'),
      notes: notes.trim() || null,
    });
    setName('');
    setPhone('');
    setNotes('');
    setModalOpen(false);
    await reload();
  };

  if (!venue) return null;

  const formatDateTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: venue.timezone || undefined,
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold">{dict.nav.reservations}</h1>
          <Badge tone="neutral">{reservations.length}</Badge>
        </div>

        <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
          + Nueva reserva
        </Button>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-[var(--serf-mut)]">Cargando reservas…</p>
      ) : reservations.length === 0 ? (
        <Card className="py-12 text-center text-sm text-[var(--serf-mut)]">
          Todavía no hay reservas registradas.
        </Card>
      ) : (
        <div className="space-y-2.5">
          {reservations.map((res) => (
            <Card
              key={res.id}
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{res.customer_name}</span>
                  <Badge tone={RES_TONE[res.status]}>{RES_LABEL[res.status]}</Badge>
                  <Badge tone="info">{res.party_size} pers.</Badge>
                </div>
                <p className="text-sm text-[var(--serf-mut)]">
                  {formatDateTime(res.reserved_at)} ·{' '}
                  <a href={`tel:${res.customer_phone}`} className="underline">
                    {res.customer_phone}
                  </a>
                </p>
                {res.notes ? (
                  <p className="text-xs text-[var(--serf-mut)]">Nota: {res.notes}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {res.status === 'pending' ? (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => handleStatus(res.id, 'confirmed')}
                  >
                    Confirmar
                  </Button>
                ) : null}
                {res.status === 'confirmed' ? (
                  <Button size="sm" onClick={() => handleStatus(res.id, 'completed')}>
                    Completada
                  </Button>
                ) : null}
                {res.status !== 'cancelled' && res.status !== 'completed' ? (
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => handleStatus(res.id, 'cancelled')}
                  >
                    {dict.common.cancel}
                  </Button>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Nueva reserva">
        <form onSubmit={handleCreate} className="space-y-3">
          {formErr ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-[var(--serf-bad)]">
              {formErr}
            </p>
          ) : null}

          <div>
            <label htmlFor="p-res-name" className="mb-1 block text-sm font-medium">
              Nombre del cliente
            </label>
            <Input
              id="p-res-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
            />
          </div>

          <div>
            <label htmlFor="p-res-phone" className="mb-1 block text-sm font-medium">
              Teléfono
            </label>
            <Input
              id="p-res-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={30}
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="p-res-guests" className="mb-1 block text-sm font-medium">
                Personas
              </label>
              <Input
                id="p-res-guests"
                type="number"
                min={1}
                max={30}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="p-res-date" className="mb-1 block text-sm font-medium">
                Fecha
              </label>
              <Input
                id="p-res-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="p-res-time" className="mb-1 block text-sm font-medium">
                Hora
              </label>
              <Input
                id="p-res-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="p-res-notes" className="mb-1 block text-sm font-medium">
              Notas (opcional)
            </label>
            <Input
              id="p-res-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={300}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit" variant="primary">
              {dict.common.save}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
