'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { updateVenue } from '@/services/venue.service';
import { usePanel } from '@/components/panel/PanelProvider';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function LegalDataPage() {
  const { venue, dict, refreshVenue } = usePanel();
  const [legalName, setLegalName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [erasePhone, setErasePhone] = useState('');
  const [eraseResult, setEraseResult] = useState<string | null>(null);

  useEffect(() => {
    if (!venue) return;
    setLegalName(venue.legal_name ?? '');
    setTaxId(venue.legal_tax_id ?? '');
    setAddress(venue.legal_address ?? '');
    setEmail(venue.legal_email ?? '');
  }, [venue]);

  if (!venue) return null;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    await updateVenue(venue.id, {
      legal_name: legalName.trim() || null,
      legal_tax_id: taxId.trim() || null,
      legal_address: address.trim() || null,
      legal_email: email.trim() || null,
    });
    await refreshVenue();
    setSavedMsg('Datos legales guardados.');
    window.setTimeout(() => setSavedMsg(null), 2500);
  };

  const handleEraseCustomer = (e: FormEvent) => {
    e.preventDefault();
    if (!erasePhone.trim()) return;
    setEraseResult(
      `Solicitud simulada: los datos asociados a "${erasePhone.trim()}" se anonimizarían en pedidos y se borrarían de reservas.`,
    );
    setErasePhone('');
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">{dict.nav.legal}</h1>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <form onSubmit={handleSave} className="space-y-3">
            <p className="text-xs text-[var(--serf-mut)]">
              Estos datos se muestran a tus clientes en el aviso de privacidad de tu carta digital.
            </p>
            <div>
              <label className="mb-1 block text-sm font-medium">Razón social o titular</label>
              <Input value={legalName} onChange={(e) => setLegalName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">NIF / CIF / Identificación fiscal</label>
              <Input value={taxId} onChange={(e) => setTaxId(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Domicilio del local</label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Email de contacto para privacidad</label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            {savedMsg ? (
              <p className="text-sm font-medium text-[var(--serf-ok)]">{savedMsg}</p>
            ) : null}

            <Button type="submit" variant="primary">
              {dict.common.save}
            </Button>
          </form>
        </Card>

        <Card className="h-fit space-y-3">
          <h2 className="text-base font-bold">Supresión de datos de cliente (RGPD / ARCO)</h2>
          <p className="text-xs text-[var(--serf-mut)]">
            Si un cliente solicita eliminar su nombre y teléfono de tus registros de reservas o
            pedidos, introduce su teléfono aquí.
          </p>
          <form onSubmit={handleEraseCustomer} className="flex gap-2">
            <Input
              type="tel"
              placeholder="+34 600 000 000"
              value={erasePhone}
              onChange={(e) => setErasePhone(e.target.value)}
            />
            <Button type="submit" variant="danger">
              Borrar datos
            </Button>
          </form>
          {eraseResult ? (
            <p className="rounded-lg bg-[var(--serf-bg)] p-2.5 text-xs text-[var(--serf-mut)]">
              {eraseResult}
            </p>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
