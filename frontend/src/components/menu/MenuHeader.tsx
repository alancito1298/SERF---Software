'use client';

import type { MenuLanguage, Venue } from '@/domain/types';
import type { MenuDictionary } from '@/i18n/menu-dict';
import { safeImageSrc } from '@/domain/image-utils';

interface MenuHeaderProps {
  venue: Venue;
  lang: MenuLanguage;
  dict: MenuDictionary;
  tableLabel: string | null;
  onChangeLang: (lang: MenuLanguage) => void;
  onOpenReservation: () => void;
}

export function MenuHeader({
  venue,
  lang,
  dict,
  tableLabel,
  onChangeLang,
  onOpenReservation,
}: MenuHeaderProps) {
  const coverUrl = safeImageSrc(venue.theme?.cover);
  const logoSrc =
    typeof venue.theme?.logo === 'string' && venue.theme.logo.startsWith('data:image/')
      ? venue.theme.logo
      : null;

  return (
    <header
      className={
        coverUrl
          ? 'relative z-10 flex min-h-[150px] items-end gap-3 bg-cover bg-center px-4 py-3 text-white'
          : 'sticky top-0 z-10 flex items-center gap-3 border-b border-[var(--serf-line)] bg-[var(--serf-bg)] px-4 py-3'
      }
      style={
        coverUrl
          ? {
              backgroundImage: `linear-gradient(rgba(0,0,0,.5), rgba(0,0,0,.5)), url("${coverUrl}")`,
            }
          : undefined
      }
    >
      {logoSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoSrc}
          alt={venue.name}
          className="h-10 w-auto max-w-[120px] rounded-md object-contain"
        />
      ) : null}

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-bold leading-tight">{venue.name}</h1>
        {tableLabel ? (
          <small
            className={
              coverUrl
                ? 'block text-xs text-white/85'
                : 'block text-xs text-[var(--serf-mut)]'
            }
          >
            {dict.table} {tableLabel}
          </small>
        ) : null}
      </div>

      {venue.accepts_reservations ? (
        <button
          type="button"
          onClick={onOpenReservation}
          className="cursor-pointer rounded-lg border border-[var(--serf-line)] bg-[var(--serf-card)] px-2.5 py-1.5 text-sm font-medium text-[var(--serf-fg)] hover:opacity-90"
        >
          {dict.book}
        </button>
      ) : null}

      <select
        aria-label="Idioma"
        value={lang}
        onChange={(e) => onChangeLang(e.target.value as MenuLanguage)}
        className="rounded-lg border border-[var(--serf-line)] bg-[var(--serf-card)] px-2 py-1.5 text-sm text-[var(--serf-fg)]"
      >
        {venue.languages.map((code) => (
          <option key={code} value={code}>
            {code.toUpperCase()}
          </option>
        ))}
      </select>
    </header>
  );
}
