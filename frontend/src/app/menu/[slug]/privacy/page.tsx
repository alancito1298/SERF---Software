'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { CountryCode, Venue } from '@/domain/types';
import { getVenueBySlug } from '@/services/venue.service';

const AUTHORITIES: Partial<Record<CountryCode, { name: string; url: string | null }>> = {
  ES: { name: 'Agencia Española de Protección de Datos (AEPD)', url: 'https://www.aepd.es' },
  IT: {
    name: 'Garante per la protezione dei dati personali',
    url: 'https://www.garanteprivacy.it',
  },
  MX: { name: 'Secretaría Anticorrupción y Buen Gobierno', url: null },
  CO: { name: 'Superintendencia de Industria y Comercio (SIC)', url: 'https://www.sic.gov.co' },
  PE: {
    name: 'Autoridad Nacional de Protección de Datos Personales',
    url: 'https://www.gob.pe/institucion/anpd',
  },
};

const BASIS_BY_COUNTRY: Record<CountryCode, string> = {
  ES: 'Gestionar tu pedido o reserva, que es la relación que solicitas al local (art. 6.1.b del RGPD).',
  IT: 'Gestionar tu pedido o reserva, que es la relación que solicitas al local (art. 6.1.b del RGPD).',
  MX: 'Gestionar tu pedido o reserva, y tu consentimiento al enviar el formulario.',
  CO: 'Al enviar el formulario, autorizas de forma previa, expresa e informada el tratamiento de tus datos (nombre y teléfono) para gestionar tu pedido o reserva.',
  PE: 'Al enviar el formulario, das tu consentimiento libre, previo, expreso e informado para gestionar tu pedido o reserva.',
  US: 'Usamos tus datos únicamente para gestionar tu pedido o reserva.',
  VE: 'Usamos tus datos únicamente para gestionar tu pedido o reserva.',
};

const RIGHTS_BY_COUNTRY: Record<CountryCode, string> = {
  ES: 'Puedes pedir acceso, rectificación, supresión, oposición, limitación o portabilidad escribiendo al contacto indicado arriba.',
  IT: 'Puedes pedir acceso, rectificación, supresión, oposición, limitación o portabilidad escribiendo al contacto indicado arriba.',
  MX: 'Puedes ejercer tus derechos ARCO (acceso, rectificación, cancelación y oposición) escribiendo al contacto indicado arriba.',
  PE: 'Puedes ejercer tus derechos ARCO escribiendo al contacto indicado arriba.',
  CO: 'Puedes conocer, actualizar, rectificar y suprimir tus datos y revocar la autorización escribiendo al contacto indicado arriba.',
  US: 'Puedes solicitar al local información sobre tus datos o su eliminación escribiendo al contacto indicado arriba.',
  VE: 'Puedes solicitar al local información sobre tus datos o su eliminación escribiendo al contacto indicado arriba.',
};

function ClientPrivacyContent() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? '';
  const [venue, setVenue] = useState<Venue | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getVenueBySlug(slug).then((v) => {
      if (active) {
        setVenue(v);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <main className="mx-auto max-w-[640px] px-4 py-10 text-sm">Cargando…</main>;
  }

  if (!venue) {
    return (
      <main className="mx-auto max-w-[640px] px-4 py-10 text-sm">
        Local no encontrado.{' '}
        <Link href="/" className="underline">
          Volver
        </Link>
      </main>
    );
  }

  const country: CountryCode = venue.country ?? 'ES';
  const authority = AUTHORITIES[country];

  return (
    <main className="mx-auto min-h-screen w-full max-w-[640px] bg-white px-4 py-8 text-[var(--serf-fg)]">
      <Link
        href={`/menu/${encodeURIComponent(venue.slug)}`}
        className="text-xs text-[var(--serf-mut)] underline"
      >
        ← Volver a la carta de {venue.name}
      </Link>

      <h1 className="mt-3 text-2xl font-bold">Protección de datos</h1>
      <p className="text-sm text-[var(--serf-mut)]">{venue.name}</p>

      <section className="mt-6 space-y-5 text-sm leading-relaxed">
        <div>
          <h2 className="font-bold">Responsable</h2>
          <p>{venue.legal_name || `${venue.name} (razón social pendiente de completar)`}</p>
          {venue.legal_tax_id ? <p>NIF/CIF: {venue.legal_tax_id}</p> : null}
          {venue.legal_address ? <p>{venue.legal_address}</p> : null}
          <p>
            Contacto:{' '}
            {venue.legal_email ? (
              <a href={`mailto:${venue.legal_email}`} className="underline">
                {venue.legal_email}
              </a>
            ) : (
              <span className="text-[var(--serf-mut)]">dato pendiente de completar por el local</span>
            )}
          </p>
        </div>

        <div>
          <h2 className="font-bold">Qué datos se recogen y para qué</h2>
          <p>
            Si pides desde tu mesa no se recogen datos personales, salvo lo que escribas en las
            notas. Si haces una reserva o un pedido a distancia, se recogen tu nombre y tu teléfono
            para gestionarlo y poder contactarte si hace falta.
          </p>
        </div>

        <div>
          <h2 className="font-bold">Base jurídica</h2>
          <p>{BASIS_BY_COUNTRY[country]}</p>
        </div>

        <div>
          <h2 className="font-bold">Destinatarios</h2>
          <p>
            Los datos se alojan en la plataforma SERF, que actúa como encargada del tratamiento por
            cuenta del local. No se venden ni se ceden a terceros salvo obligación legal. Si pagas
            con tarjeta, el pago lo procesa Stripe en la cuenta del local; SERF no recibe ni
            almacena los datos de tu tarjeta.
          </p>
        </div>

        <div>
          <h2 className="font-bold">Conservación</h2>
          <p>Tu nombre y tu teléfono se eliminan automáticamente a los 60 días.</p>
        </div>

        <div>
          <h2 className="font-bold">Tus derechos</h2>
          <p>{RIGHTS_BY_COUNTRY[country]}</p>
          {authority ? (
            <p className="mt-2 text-xs text-[var(--serf-mut)]">
              Autoridad de control:{' '}
              {authority.url ? (
                <a
                  href={authority.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {authority.name}
                </a>
              ) : (
                authority.name
              )}
              .
            </p>
          ) : null}
        </div>
      </section>
    </main>
  );
}

export default function ClientPrivacyPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">…</div>}>
      <ClientPrivacyContent />
    </Suspense>
  );
}
