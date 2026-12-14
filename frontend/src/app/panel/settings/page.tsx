'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { CountryCode, MenuLanguage } from '@/domain/types';
import { updateVenue } from '@/services/venue.service';
import { usePanel } from '@/components/panel/PanelProvider';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';

const ALL_MENU_LANGS: Array<{ code: MenuLanguage; label: string }> = [
  { code: 'es', label: 'Español (ES)' },
  { code: 'en', label: 'English (EN)' },
  { code: 'gl', label: 'Galego (GL)' },
  { code: 'it', label: 'Italiano (IT)' },
  { code: 'fr', label: 'Français (FR)' },
  { code: 'de', label: 'Deutsch (DE)' },
];

const COUNTRIES: Array<{ code: CountryCode; label: string; currency: string; tz: string; locale: string }> = [
  { code: 'ES', label: 'España', currency: 'EUR', tz: 'Europe/Madrid', locale: 'es-ES' },
  { code: 'IT', label: 'Italia', currency: 'EUR', tz: 'Europe/Rome', locale: 'it-IT' },
  { code: 'MX', label: 'México', currency: 'MXN', tz: 'America/Mexico_City', locale: 'es-MX' },
  { code: 'CO', label: 'Colombia', currency: 'COP', tz: 'America/Bogota', locale: 'es-CO' },
  { code: 'PE', label: 'Perú', currency: 'PEN', tz: 'America/Lima', locale: 'es-PE' },
  { code: 'US', label: 'Estados Unidos', currency: 'USD', tz: 'America/New_York', locale: 'en-US' },
  { code: 'VE', label: 'Venezuela', currency: 'USD', tz: 'America/Caracas', locale: 'es-VE' },
];

export default function SettingsPage() {
  const { venue, dict, refreshVenue } = usePanel();
  const [name, setName] = useState('');
  const [country, setCountry] = useState<CountryCode>('ES');
  const [currency, setCurrency] = useState('EUR');
  const [timezone, setTimezone] = useState('Europe/Madrid');
  const [languages, setLanguages] = useState<MenuLanguage[]>(['es', 'en']);
  const [defaultLang, setDefaultLang] = useState<MenuLanguage>('es');
  const [acceptsCash, setAcceptsCash] = useState(true);
  const [acceptsCard, setAcceptsCard] = useState(false);
  const [acceptsReservations, setAcceptsReservations] = useState(false);
  const [capacity, setCapacity] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!venue) return;
    setName(venue.name);
    setCountry(venue.country ?? 'ES');
    setCurrency(venue.currency);
    setTimezone(venue.timezone);
    setLanguages(venue.languages);
    setDefaultLang(venue.default_language);
    setAcceptsCash(venue.accepts_cash);
    setAcceptsCard(venue.accepts_card);
    setAcceptsReservations(venue.accepts_reservations);
    setCapacity(venue.reservation_capacity ? String(venue.reservation_capacity) : '');
  }, [venue]);

  if (!venue) return null;

  const toggleLang = (code: MenuLanguage) => {
    setLanguages((prev) => {
      if (prev.includes(code)) {
        if (prev.length === 1) return prev;
        const next = prev.filter((l) => l !== code);
        if (defaultLang === code) setDefaultLang(next[0]);
        return next;
      }
      return [...prev, code];
    });
  };

  const handleCountryChange = (nextCountry: CountryCode) => {
    setCountry(nextCountry);
    const preset = COUNTRIES.find((c) => c.code === nextCountry);
    if (preset) {
      setCurrency(preset.currency);
      setTimezone(preset.tz);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const preset = COUNTRIES.find((c) => c.code === country);
    await updateVenue(venue.id, {
      name: name.trim() || venue.name,
      country,
      currency: currency.trim().toUpperCase() || 'EUR',
      timezone: timezone.trim() || 'Europe/Madrid',
      locale: preset?.locale ?? venue.locale,
      languages,
      default_language: languages.includes(defaultLang) ? defaultLang : languages[0],
      accepts_cash: acceptsCash,
      accepts_card: acceptsCard,
      accepts_reservations: acceptsReservations,
      reservation_capacity: capacity ? Math.max(1, Number(capacity)) : null,
    });
    await refreshVenue();
    setSavedMsg('Ajustes guardados.');
    window.setTimeout(() => setSavedMsg(null), 2500);
  };

  const handleToggleStripeDemo = async () => {
    await updateVenue(venue.id, {
      stripe_charges_enabled: !venue.stripe_charges_enabled,
      stripe_account_id: venue.stripe_charges_enabled ? null : 'acct_demo_connected',
    });
    await refreshVenue();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">{dict.nav.settings}</h1>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Nombre del local</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">País</label>
                <Select
                  value={country}
                  onChange={(e) => handleCountryChange(e.target.value as CountryCode)}
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Moneda</label>
                <Input
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  maxLength={3}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Zona horaria</label>
              <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">Idiomas de la carta</label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_MENU_LANGS.map((l) => {
                  const active = languages.includes(l.code);
                  return (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => toggleLang(l.code)}
                      className={[
                        'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition',
                        active
                          ? 'border-[var(--serf-fg)] bg-[var(--serf-fg)] text-white'
                          : 'border-[var(--serf-line)] bg-[var(--serf-card)] text-[var(--serf-mut)]',
                      ].join(' ')}
                    >
                      {l.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Idioma principal</label>
              <Select
                value={defaultLang}
                onChange={(e) => setDefaultLang(e.target.value as MenuLanguage)}
              >
                {languages.map((code) => (
                  <option key={code} value={code}>
                    {code.toUpperCase()}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2 border-t border-[var(--serf-line)] pt-3 text-sm">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={acceptsCash}
                  onChange={(e) => setAcceptsCash(e.target.checked)}
                />
                Aceptar pago en efectivo
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={acceptsCard}
                  onChange={(e) => setAcceptsCard(e.target.checked)}
                />
                Aceptar pago con tarjeta (requiere Stripe activo)
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={acceptsReservations}
                  onChange={(e) => setAcceptsReservations(e.target.checked)}
                />
                Aceptar reservas desde la carta
              </label>
            </div>

            {acceptsReservations ? (
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Aforo máximo por hora (opcional)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={500}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  placeholder="Sin límite"
                />
              </div>
            ) : null}

            {savedMsg ? (
              <p className="text-sm font-medium text-[var(--serf-ok)]">{savedMsg}</p>
            ) : null}

            <Button type="submit" variant="primary">
              {dict.common.save}
            </Button>
          </form>
        </Card>

        {/* Tarjeta Stripe Connect */}
        <Card className="h-fit space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Cobro con tarjeta (Stripe Connect)</h2>
            <Badge tone={venue.stripe_charges_enabled ? 'success' : 'warning'}>
              {venue.stripe_charges_enabled ? 'Conectado' : 'No conectado'}
            </Badge>
          </div>
          <p className="text-sm text-[var(--serf-mut)]">
            Los pagos con tarjeta se abonan directamente en la cuenta Stripe de tu local. En esta
            fase de solo frontend puedes simular el estado de conexión.
          </p>
          <Button
            variant={venue.stripe_charges_enabled ? 'secondary' : 'primary'}
            onClick={handleToggleStripeDemo}
          >
            {venue.stripe_charges_enabled
              ? 'Desconectar Stripe (Demo)'
              : 'Conectar con Stripe (Demo)'}
          </Button>
        </Card>
      </div>
    </div>
  );
}
