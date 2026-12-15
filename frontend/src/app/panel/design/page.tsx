'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { VenueFont } from '@/domain/types';
import {
  VENUE_FONT_STACKS,
  getContrastColor,
  isValidHex,
} from '@/domain/formatters';
import { resizeImageToDataUrl, safeImageSrc } from '@/domain/image-utils';
import { updateVenue } from '@/services/venue.service';
import { usePanel } from '@/components/panel/PanelProvider';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';

export default function DesignPage() {
  const { venue, dict, refreshVenue } = usePanel();
  const [primary, setPrimary] = useState('#1f6feb');
  const [background, setBackground] = useState('#ffffff');
  const [text, setText] = useState('#1c1b1a');
  const [font, setFont] = useState<VenueFont>('sans');
  const [logo, setLogo] = useState<string | null>(null);
  const [cover, setCover] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!venue) return;
    const th = venue.theme ?? {};
    setPrimary(isValidHex(th.primary) ? th.primary : '#1f6feb');
    setBackground(isValidHex(th.background) ? th.background : '#ffffff');
    setText(isValidHex(th.text) ? th.text : '#1c1b1a');
    setFont(th.font ?? 'sans');
    setLogo(th.logo ?? null);
    setCover(th.cover ?? null);
  }, [venue]);

  if (!venue) return null;

  const handleLogoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await resizeImageToDataUrl(file, 320, 0.9);
    setLogo(dataUrl);
  };

  const handleCoverFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await resizeImageToDataUrl(file, 1200, 0.82);
    setCover(dataUrl);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    await updateVenue(venue.id, {
      theme: { primary, background, text, font, logo, cover },
    });
    await refreshVenue();
    setSavedMsg('Diseño guardado correctamente.');
    window.setTimeout(() => setSavedMsg(null), 2500);
  };

  const onPrimary = getContrastColor(primary);
  const coverSrc = safeImageSrc(cover);

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">{dict.nav.design}</h1>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Color principal</label>
                <input
                  type="color"
                  value={primary}
                  onChange={(e) => setPrimary(e.target.value)}
                  className="h-11 w-full cursor-pointer rounded-lg border border-[var(--serf-line)] p-1"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Fondo</label>
                <input
                  type="color"
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                  className="h-11 w-full cursor-pointer rounded-lg border border-[var(--serf-line)] p-1"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Texto</label>
                <input
                  type="color"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="h-11 w-full cursor-pointer rounded-lg border border-[var(--serf-line)] p-1"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Tipografía</label>
              <Select value={font} onChange={(e) => setFont(e.target.value as VenueFont)}>
                <option value="sans">Moderna (Sans-serif)</option>
                <option value="serif">Clásica (Serif)</option>
                <option value="round">Redondeada (Rounded)</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium">Logotipo</label>
              <p className="text-xs text-[var(--serf-mut)]">
                Recomendado: 320 × 320 px (PNG o WebP con fondo transparente).
              </p>
              <Input type="file" accept="image/*" onChange={handleLogoFile} />
              {logo ? (
                <div className="flex items-center gap-3 pt-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo} alt="Logo" className="h-10 w-auto rounded object-contain" />
                  <Button size="sm" variant="danger" onClick={() => setLogo(null)}>
                    Quitar logo
                  </Button>
                </div>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium">Imagen de portada</label>
              <p className="text-xs text-[var(--serf-mut)]">
                Tamaño recomendado: <strong>1200 × 400 px</strong> (formato horizontal 3:1, JPG, PNG o
                WebP). Se ajustará automáticamente al ancho de la cabecera.
              </p>
              <Input type="file" accept="image/*" onChange={handleCoverFile} />
              {coverSrc ? (
                <div className="flex items-center gap-3 pt-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverSrc}
                    alt="Portada"
                    className="h-12 w-24 rounded object-cover"
                  />
                  <Button size="sm" variant="danger" onClick={() => setCover(null)}>
                    Quitar portada
                  </Button>
                </div>
              ) : null}
            </div>

            {savedMsg ? (
              <p className="text-sm font-medium text-[var(--serf-ok)]">{savedMsg}</p>
            ) : null}

            <Button type="submit" variant="primary">
              {dict.common.save}
            </Button>
          </form>
        </Card>

        {/* Vista previa en vivo */}
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-[var(--serf-mut)]">Vista previa en vivo</h2>
          <div
            className="overflow-hidden rounded-2xl border border-[var(--serf-line)] shadow-sm"
            style={{
              background,
              color: text,
              fontFamily: VENUE_FONT_STACKS[font],
            }}
          >
            <div
              className="flex items-end gap-3 px-4 py-4"
              style={
                coverSrc
                  ? {
                      minHeight: 120,
                      backgroundImage: `linear-gradient(rgba(0,0,0,.45), rgba(0,0,0,.45)), url("${coverSrc}")`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      color: '#ffffff',
                    }
                  : { borderBottom: '1px solid rgba(0,0,0,0.12)' }
              }
            >
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} alt={venue.name} className="h-9 w-auto rounded object-contain" />
              ) : null}
              <div>
                <div className="text-lg font-bold leading-tight">{venue.name}</div>
                <div className="text-xs opacity-80">Mesa 1</div>
              </div>
            </div>

            <div className="space-y-3 p-4">
              <div
                className="border-b-2 pb-1 text-base font-bold"
                style={{ borderColor: primary }}
              >
                Comida
              </div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold">Pulpo a feira</div>
                  <div className="text-xs opacity-70">Con patata y pimentón</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">16,00 €</span>
                  <span
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-lg font-medium"
                    style={{ background: primary, color: onPrimary }}
                  >
                    +
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
