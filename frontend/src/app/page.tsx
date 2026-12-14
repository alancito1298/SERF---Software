import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ResetDemoButton } from '@/components/shared/ResetDemoButton';

const PHASES = [
  { name: 'Fase 0 · Cimientos y Mock API', status: 'Completada', tone: 'success' as const },
  { name: 'Fase 1 · Carta Digital (/menu/[slug])', status: 'Completada', tone: 'success' as const },
  { name: 'Fase 2 · Auth y Shell del Panel', status: 'Completada', tone: 'success' as const },
  { name: 'Fase 3 · Pedidos y Reservas', status: 'Completada', tone: 'success' as const },
  { name: 'Fase 4 · Menú e Inventario', status: 'Completada', tone: 'success' as const },
  { name: 'Fase 5 · Diseño, QR, Ajustes y Ventas', status: 'Completada', tone: 'success' as const },
  { name: 'Fase 6 · Legal, PWA y Pulido', status: 'Completada', tone: 'success' as const },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">SERF Frontend</h1>
            <Badge tone="success">Roadmap Completo</Badge>
          </div>
          <p className="text-sm text-[var(--serf-mut)]">
            Frontend completo en Next.js App Router con datos mockeados en localStorage, listo para
            conectar el backend cuando lo decidas.
          </p>
        </div>
        <ResetDemoButton />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Accesos rápidos</h2>
          <p className="text-sm text-[var(--serf-mut)]">
            Prueba tanto la experiencia del cliente como el panel de gestión con los datos de{' '}
            <strong>Bar Demo</strong>.
          </p>
          <div className="flex flex-col gap-2 pt-1 text-sm">
            <Link
              href="/menu/demo-bar?t=9915f999-eef3-441f-a21b-566b504148ef"
              className="rounded-lg border border-[var(--serf-line)] px-3 py-2 font-medium hover:bg-black/5"
            >
              Carta digital (Bar Demo · Mesa 1) →
            </Link>
            <Link
              href="/panel/orders"
              className="rounded-lg border border-[var(--serf-line)] px-3 py-2 font-medium hover:bg-black/5"
            >
              Panel de gestión (/panel/orders) →
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-[var(--serf-line)] px-3 py-2 font-medium hover:bg-black/5"
            >
              Acceso / Registro (/login) →
            </Link>
            <Link
              href="/legal"
              className="rounded-lg border border-[var(--serf-line)] px-3 py-2 font-medium hover:bg-black/5"
            >
              Información legal (/legal) →
            </Link>
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Estado de la hoja de ruta</h2>
          <ul className="divide-y divide-[var(--serf-line)] text-sm">
            {PHASES.map((phase) => (
              <li key={phase.name} className="flex items-center justify-between py-2">
                <span>{phase.name}</span>
                <Badge tone={phase.tone}>{phase.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </main>
  );
}
