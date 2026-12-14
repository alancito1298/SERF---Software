'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { MenuLanguage, Venue } from '@/domain/types';
import type { MenuDictionary } from '@/i18n/menu-dict';
import { wallToISO } from '@/domain/formatters';
import { createReservation } from '@/services/reservations.service';
import { Modal } from '@/components/ui/Modal';

interface ReservationSheetProps {
  open: boolean;
  onClose: () => void;
  venue: Venue;
  lang: MenuLanguage;
  dict: MenuDictionary;
}

export function ReservationSheet({
  open,
  onClose,
  venue,
  lang,
  dict,
}: ReservationSheetProps) {
  const todayLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [guests, setGuests] = useState('2');
  const [date, setDate] = useState(todayLocal);
  const [time, setTime] = useState('20:30');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const handleClose = () => {
    setConfirmed(false);
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const partySize = parseInt(guests, 10);
    if (!name.trim() || !phone.trim() || !date || !time || !(partySize >= 1)) {
      setError(dict.resFill);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await createReservation({
        venue_id: venue.id,
        customer_name: name,
        customer_phone: phone,
        party_size: Math.min(30, partySize),
        reserved_at: wallToISO(date, time, venue.timezone || 'Europe/Madrid'),
        notes: notes.trim() || null,
      });
      setConfirmed(true);
      setName('');
      setPhone('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={confirmed ? dict.resOk : dict.resTitle}
      variant="sheet"
    >
      {confirmed ? (
        <div className="space-y-4">
          <p className="text-sm text-[var(--serf-mut)]">{dict.resOkTxt}</p>
          <button
            type="button"
            onClick={handleClose}
            className="w-full cursor-pointer rounded-xl bg-[var(--serf-primary)] px-4 py-3.5 text-center text-base font-semibold text-[var(--serf-on-primary)]"
          >
            {dict.close}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          ) : null}

          <div>
            <label htmlFor="res-name" className="mb-1 block text-sm font-semibold">
              {dict.name}
            </label>
            <input
              id="res-name"
              type="text"
              maxLength={80}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[var(--serf-line)] bg-[var(--serf-card)] px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="res-phone" className="mb-1 block text-sm font-semibold">
              {dict.phone}
            </label>
            <input
              id="res-phone"
              type="tel"
              maxLength={30}
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-[var(--serf-line)] bg-[var(--serf-card)] px-3 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="res-guests" className="mb-1 block text-sm font-semibold">
                {dict.guests}
              </label>
              <input
                id="res-guests"
                type="number"
                min={1}
                max={30}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className="w-full rounded-xl border border-[var(--serf-line)] bg-[var(--serf-card)] px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="res-date" className="mb-1 block text-sm font-semibold">
                {dict.date}
              </label>
              <input
                id="res-date"
                type="date"
                min={todayLocal}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--serf-line)] bg-[var(--serf-card)] px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="res-time" className="mb-1 block text-sm font-semibold">
                {dict.time}
              </label>
              <input
                id="res-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-xl border border-[var(--serf-line)] bg-[var(--serf-card)] px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="res-notes" className="mb-1 block text-sm font-semibold">
              {dict.resNotes}
            </label>
            <input
              id="res-notes"
              type="text"
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[var(--serf-line)] bg-[var(--serf-card)] px-3 py-2.5 text-sm"
            />
          </div>

          <p className="pt-1 text-xs text-[var(--serf-mut)]">
            <Link
              href={`/menu/${encodeURIComponent(venue.slug)}/privacy?l=${lang}`}
              className="underline"
            >
              {dict.priv}
            </Link>
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-xl bg-[var(--serf-primary)] px-4 py-3.5 text-center text-base font-semibold text-[var(--serf-on-primary)] disabled:opacity-50"
          >
            {dict.resSend}
          </button>
        </form>
      )}
    </Modal>
  );
}
