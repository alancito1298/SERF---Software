'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import qrcode from '@/lib/qrcode';
import type { VenueTable } from '@/domain/types';
import { createTables, listTables, toggleTableActive } from '@/services/venue.service';
import { usePanel } from '@/components/panel/PanelProvider';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

function QrSvg({ text, label }: { text: string; label: string }) {
  const { viewBox, pathD } = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    const m = 2;
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
      }
    }
    return {
      viewBox: `${-m} ${-m} ${n + 2 * m} ${n + 2 * m}`,
      pathD: d,
    };
  }, [text]);

  return (
    <svg
      viewBox={viewBox}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
      className="mx-auto my-2 block w-full max-w-[190px]"
    >
      <rect x="-2" y="-2" width="100%" height="100%" fill="#ffffff" />
      <path d={pathD} fill="#000000" />
    </svg>
  );
}

function parseTableLabels(raw: string): string[] {
  const trimmed = raw.trim();
  const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(trimmed);
  if (rangeMatch) {
    const start = Number(rangeMatch[1]);
    const end = Math.min(start + 99, Number(rangeMatch[2]));
    const labels: string[] = [];
    for (let i = start; i <= end; i++) labels.push(String(i));
    return labels;
  }
  return trimmed
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function TablesPage() {
  const { venue, dict } = usePanel();
  const [tables, setTables] = useState<VenueTable[]>([]);
  const [origin, setOrigin] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [labelsInput, setLabelsInput] = useState('');

  const reload = useCallback(async () => {
    if (!venue) return;
    const data = await listTables(venue.id);
    setTables(
      [...data].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })),
    );
  }, [venue]);

  useEffect(() => {
    if (typeof window !== 'undefined') setOrigin(window.location.origin);
    reload();
  }, [reload]);

  if (!venue) return null;

  const handleAddTables = async (e: FormEvent) => {
    e.preventDefault();
    const labels = parseTableLabels(labelsInput);
    if (labels.length === 0) return;
    await createTables(venue.id, labels);
    setLabelsInput('');
    setModalOpen(false);
    await reload();
  };

  const handleToggle = async (table: VenueTable) => {
    await toggleTableActive(table.id, !table.active);
    await reload();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-xl font-bold">{dict.nav.tables}</h1>
        <div className="flex gap-2">
          <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
            + Mesas
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            Imprimir QR
          </Button>
        </div>
      </div>

      {tables.length === 0 ? (
        <Card className="py-12 text-center text-sm text-[var(--serf-mut)] print:hidden">
          No tienes mesas creadas todavía. Pulsa <strong>+ Mesas</strong> para generar tus códigos
          QR.
        </Card>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 print:grid-cols-2">
          {tables.map((t) => {
            const path = `/menu/${encodeURIComponent(venue.slug)}?t=${t.code}`;
            const fullUrl = origin ? `${origin}${path}` : path;
            return (
              <Card
                key={t.id}
                className={[
                  'break-inside-avoid text-center print:border-black',
                  !t.active ? 'opacity-45 print:hidden' : '',
                ].join(' ')}
              >
                <div className="text-sm font-semibold">{venue.name}</div>
                <QrSvg text={fullUrl} label={`QR de la mesa ${t.label}`} />
                <div className="text-2xl font-bold">
                  {dict.common.table} {t.label}
                </div>
                <p className="mt-1 text-xs text-[var(--serf-mut)]">
                  Escanea para ver la carta y pedir / Scan to order
                </p>
                <div className="mt-3 flex justify-center gap-1.5 print:hidden">
                  <Link href={path} target="_blank">
                    <Button size="sm">Abrir</Button>
                  </Link>
                  <Button size="sm" onClick={() => handleToggle(t)}>
                    {t.active ? 'Desactivar' : 'Activar'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Añadir mesas">
        <form onSubmit={handleAddTables} className="space-y-3">
          <p className="text-xs text-[var(--serf-mut)]">
            Escribe un rango numérico (ej. <code>1-10</code>) o nombres separados por comas (ej.{' '}
            <code>Terraza 1, Terraza 2, Barra</code>).
          </p>
          <Input
            value={labelsInput}
            onChange={(e) => setLabelsInput(e.target.value)}
            placeholder="5-8 o Terraza 1, Terraza 2"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit" variant="primary">
              {dict.common.add}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
