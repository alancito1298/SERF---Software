import type { I18nText, MenuLanguage, VenueFont } from '@/domain/types';

export const VENUE_FONT_STACKS: Record<VenueFont, string> = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  round: 'ui-rounded, "SF Pro Rounded", Nunito, "Segoe UI", system-ui, sans-serif',
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function isValidHex(value?: string | null): value is string {
  return typeof value === 'string' && HEX_RE.test(value);
}

/** Calcula la luminancia relativa WCAG para elegir texto blanco o negro sobre un color hex. */
export function getLuminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return (
    0.2126 * channel(n >> 16) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
}

export function getContrastColor(hex: string): '#000000' | '#ffffff' {
  return getLuminance(hex) > 0.4 ? '#000000' : '#ffffff';
}

export function formatMoney(
  amount: number,
  currency = 'EUR',
  locale = 'es-ES',
): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function formatTimeHHMM(
  isoDate: string,
  locale = 'es-ES',
  timeZone?: string,
): string {
  return new Date(isoDate).toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: timeZone || undefined,
  });
}

export function getLocalizedText(
  textMap: I18nText | null | undefined,
  lang: MenuLanguage,
  fallbackLang: MenuLanguage = 'es',
): string {
  if (!textMap) return '';
  return (
    textMap[lang] ||
    textMap[fallbackLang] ||
    Object.values(textMap).find((v) => Boolean(v)) ||
    ''
  );
}

/** Convierte una fecha + hora local en la zona horaria del local a ISO UTC. */
export function wallToISO(dateStr: string, timeStr: string, timeZone: string): string {
  const [Y, M, D] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const target = Date.UTC(Y, M - 1, D, hh, mm);
  let utc = target;
  for (let i = 0; i < 2; i++) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(new Date(utc));
    const getPart = (type: string) => Number(parts.find((x) => x.type === type)?.value ?? 0);
    utc +=
      target -
      Date.UTC(
        getPart('year'),
        getPart('month') - 1,
        getPart('day'),
        getPart('hour'),
        getPart('minute'),
      );
  }
  return new Date(utc).toISOString();
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function safeHttpsUrl(url?: string | null): string | null {
  if (typeof url === 'string' && /^https:\/\/[^\s"'()<>]+$/.test(url)) {
    return url;
  }
  return null;
}

export function playNotificationBeep(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    osc.connect(ctx.destination);
    osc.frequency.value = 880;
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // El navegador puede bloquear audio sin interacción previa
  }
}
