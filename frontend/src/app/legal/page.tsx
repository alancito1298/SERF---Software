'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { PanelLanguage } from '@/domain/types';

const COPY: Record<
  PanelLanguage,
  {
    title: string;
    updated: string;
    nav: { notice: string; terms: string; privacy: string; dpa: string; countries: string };
    sections: Array<{ id: string; heading: string; paragraphs: string[] }>;
  }
> = {
  es: {
    title: 'Información legal',
    updated: 'Última actualización: 21 de noviembre de 2026',
    nav: {
      notice: 'Aviso legal',
      terms: 'Condiciones de uso',
      privacy: 'Política de privacidad',
      dpa: 'Contrato de encargado del tratamiento',
      countries: 'Notas por país',
    },
    sections: [
      {
        id: 'notice',
        heading: '1. Aviso legal',
        paragraphs: [
          'SERF es una aplicación web que permite a bares, restaurantes y cafeterías ofrecer su carta digital, recibir pedidos y reservas y gestionar su local.',
          'Cada local es responsable de los contenidos que publica (carta, precios, alérgenos e imágenes) y de sus obligaciones fiscales y de consumo.',
        ],
      },
      {
        id: 'terms',
        heading: '2. Condiciones de uso del servicio',
        paragraphs: [
          'Estas condiciones regulan el uso de SERF por parte de los locales que crean una cuenta en el panel de gestión. El uso de la carta digital por parte de los clientes del local es gratuito.',
          'El local se compromete a mantener actualizados sus precios, disponibilidad y declaración de alérgenos (Reglamento UE 1169/2011 o normativa local aplicable).',
        ],
      },
      {
        id: 'privacy',
        heading: '3. Política de privacidad',
        paragraphs: [
          'Tratamos los datos de cuenta del titular del local únicamente para prestar el servicio, gestionar el acceso y cumplir obligaciones legales.',
          'Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo al contacto legal de la plataforma.',
        ],
      },
      {
        id: 'dpa',
        heading: '4. Contrato de encargado del tratamiento (DPA)',
        paragraphs: [
          'Cuando un cliente realiza una reserva o un pedido, el local actúa como responsable del tratamiento y SERF actúa como encargado del tratamiento conforme al art. 28 del RGPD.',
          'Los datos personales de clientes (nombre y teléfono) se eliminan o anonimizan automáticamente a los 60 días.',
        ],
      },
      {
        id: 'countries',
        heading: '5. Notas por país',
        paragraphs: [
          'SERF adapta el aviso de privacidad mostrado al cliente según el país configurado por el local (España, Italia, México, Colombia, Perú, Estados Unidos y Venezuela).',
        ],
      },
    ],
  },
  en: {
    title: 'Legal information',
    updated: 'Last updated: November 21, 2026',
    nav: {
      notice: 'Legal notice',
      terms: 'Terms of use',
      privacy: 'Privacy policy',
      dpa: 'Data processing agreement',
      countries: 'Country notes',
    },
    sections: [
      {
        id: 'notice',
        heading: '1. Legal notice',
        paragraphs: [
          'SERF is a web application enabling bars, restaurants, and cafés to publish their digital menu, receive orders and bookings, and manage venue operations.',
          'Each venue is solely responsible for its published menu, pricing, allergen declarations, and tax compliance.',
        ],
      },
      {
        id: 'terms',
        heading: '2. Terms of use',
        paragraphs: [
          'These terms govern the use of SERF by venues creating a panel account. Customer access to the digital menu is free.',
          'Venues must keep prices, stock availability, and allergen disclosures accurate and up to date.',
        ],
      },
      {
        id: 'privacy',
        heading: '3. Privacy policy',
        paragraphs: [
          'We process venue account data solely to provide the service, manage authentication, and comply with legal obligations.',
        ],
      },
      {
        id: 'dpa',
        heading: '4. Data Processing Agreement (DPA)',
        paragraphs: [
          'For customer orders and bookings, the venue acts as Data Controller and SERF acts as Data Processor under GDPR Art. 28.',
          'Customer personal details (name and phone) are automatically anonymized or deleted after 60 days.',
        ],
      },
      {
        id: 'countries',
        heading: '5. Country notes',
        paragraphs: [
          'Customer privacy notices automatically adapt to the legal framework of the venue’s configured country (ES, IT, MX, CO, PE, US, VE).',
        ],
      },
    ],
  },
  it: {
    title: 'Informazioni legali',
    updated: 'Ultimo aggiornamento: 21 novembre 2026',
    nav: {
      notice: 'Note legali',
      terms: 'Condizioni d’uso',
      privacy: 'Informativa sulla privacy',
      dpa: 'Accordo sul trattamento dei dati',
      countries: 'Note per paese',
    },
    sections: [
      {
        id: 'notice',
        heading: '1. Note legali',
        paragraphs: [
          'SERF è un’applicazione web che consente a bar, ristoranti e caffetterie di pubblicare il menu digitale, ricevere ordini e prenotazioni e gestire il locale.',
        ],
      },
      {
        id: 'terms',
        heading: '2. Condizioni d’uso',
        paragraphs: [
          'Ogni locale è responsabile dell’esattezza di prezzi, disponibilità e informazioni sugli allergeni.',
        ],
      },
      {
        id: 'privacy',
        heading: '3. Informativa sulla privacy',
        paragraphs: [
          'Trattiamo i dati dell’account del locale esclusivamente per erogare il servizio e adempiere agli obblighi di legge.',
        ],
      },
      {
        id: 'dpa',
        heading: '4. Accordo sul trattamento dei dati (DPA)',
        paragraphs: [
          'Il locale agisce come Titolare del trattamento e SERF come Responsabile ai sensi dell’art. 28 GDPR. I dati dei clienti vengono eliminati dopo 60 giorni.',
        ],
      },
      {
        id: 'countries',
        heading: '5. Note per paese',
        paragraphs: [
          'L’informativa cliente si adatta automaticamente al paese configurato dal locale.',
        ],
      },
    ],
  },
};

function LegalContent() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get('lang');
  const initialLang: PanelLanguage =
    initialParam === 'en' || initialParam === 'it' || initialParam === 'es' ? initialParam : 'es';
  const [lang, setLang] = useState<PanelLanguage>(initialLang);

  const data = COPY[lang];

  return (
    <main className="mx-auto w-full max-w-[760px] bg-white px-4 py-8 text-[var(--serf-fg)]">
      <div className="mb-5 flex items-center justify-between">
        <Link href="/" className="text-sm text-[var(--serf-mut)] underline">
          ← SERF
        </Link>
        <div className="flex gap-3 text-sm">
          {(['es', 'en', 'it'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={[
                'cursor-pointer underline-offset-4',
                lang === code ? 'font-bold underline' : 'text-[var(--serf-mut)]',
              ].join(' ')}
            >
              {code === 'es' ? 'Español' : code === 'en' ? 'English' : 'Italiano'}
            </button>
          ))}
        </div>
      </div>

      <h1 className="text-center text-2xl font-bold">{data.title}</h1>
      <p className="mt-1 text-center text-sm text-[var(--serf-mut)]">{data.updated}</p>

      <nav className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm underline">
        <a href={`#${lang}-notice`}>{data.nav.notice}</a>
        <a href={`#${lang}-terms`}>{data.nav.terms}</a>
        <a href={`#${lang}-privacy`}>{data.nav.privacy}</a>
        <a href={`#${lang}-dpa`}>{data.nav.dpa}</a>
        <a href={`#${lang}-countries`}>{data.nav.countries}</a>
      </nav>

      <div className="mt-8 space-y-8">
        {data.sections.map((sec) => (
          <section
            key={sec.id}
            id={`${lang}-${sec.id}`}
            className="border-t-2 border-[var(--serf-fg)] pt-3"
          >
            <h2 className="mb-2 text-lg font-bold">{sec.heading}</h2>
            <div className="space-y-2 text-sm leading-relaxed">
              {sec.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}

export default function LegalPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">…</div>}>
      <LegalContent />
    </Suspense>
  );
}
