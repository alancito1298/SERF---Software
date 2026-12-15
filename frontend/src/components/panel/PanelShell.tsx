'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { usePanel } from '@/components/panel/PanelProvider';
import { LanguageSelect } from '@/components/panel/LanguageSelect';
import { Button } from '@/components/ui/Button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PanelShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { ready, user, venue, lang, setLang, dict, logout } = usePanel();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!venue) {
      router.replace('/onboarding');
    }
  }, [ready, user, venue, router]);

  const handleInstall = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  if (!ready || !user || !venue) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[var(--serf-mut)]">
        Cargando panel…
      </div>
    );
  }

  const tabs = [
    { href: '/panel/orders', label: dict.nav.orders },
    { href: '/panel/reservations', label: dict.nav.reservations },
    { href: '/panel/menu', label: dict.nav.menu },
    { href: '/panel/inventory', label: dict.nav.inventory },
    { href: '/panel/design', label: dict.nav.design },
    { href: '/panel/legal', label: dict.nav.legal },
    { href: '/panel/settings', label: dict.nav.settings },
    { href: '/panel/tables', label: dict.nav.tables },
    { href: '/panel/sales', label: dict.nav.sales },
  ];

  return (
    <div className="min-h-screen bg-[var(--serf-bg)] text-[var(--serf-fg)]">
      <header className="sticky top-0 z-20 border-b border-[var(--serf-line)] bg-[var(--serf-card)] px-4 py-2.5 print:hidden">
        <div className="mx-auto flex max-w-[1060px] flex-wrap items-center gap-2">
          <div className="mr-auto flex items-center gap-2.5">
            <Link href="/panel/orders" className="text-base font-bold tracking-tight">
              {venue.name}
            </Link>
            <Link
              href={`/menu/${encodeURIComponent(venue.slug)}`}
              target="_blank"
              className="rounded-md border border-[var(--serf-line)] px-2 py-0.5 text-xs text-[var(--serf-mut)] hover:bg-black/5"
            >
              Ver carta ↗
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSelect value={lang} onChange={setLang} />
            {installEvent ? (
              <Button size="sm" onClick={handleInstall}>
                {dict.common.installApp}
              </Button>
            ) : null}
            <Button size="sm" onClick={handleLogout}>
              {dict.auth.logout}
            </Button>
          </div>

          <nav
            aria-label="Secciones del panel"
            className="flex w-full items-center gap-1.5 overflow-x-auto pt-1 pb-0.5"
          >
            <button
              type="button"
              onClick={() => router.back()}
              aria-label={dict.common.back}
              className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--serf-line)] bg-[var(--serf-bg)] px-2.5 py-1.5 text-sm font-medium text-[var(--serf-fg)] transition hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
            >
              <span aria-hidden="true">←</span>
              <span>{dict.common.back}</span>
            </button>
            {tabs.map((tab) => {
              const active = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={[
                    'whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm font-medium transition',
                    active
                      ? 'border-[var(--serf-fg)] bg-[var(--serf-fg)] text-white'
                      : 'border-[var(--serf-line)] bg-[var(--serf-card)] text-[var(--serf-fg)] hover:bg-black/5',
                  ].join(' ')}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1060px] px-4 py-5">{children}</main>
    </div>
  );
}
