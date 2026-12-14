'use client';

import { useEffect, useState } from 'react';
import type { InventoryItem, Product } from '@/domain/types';
import {
  listInventory,
  listProductIngredients,
  setProductIngredients,
} from '@/services/inventory.service';
import { getLocalizedText } from '@/domain/formatters';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';

interface RecipeModalProps {
  open: boolean;
  onClose: () => void;
  venueId: string;
  defaultLang: 'es' | 'en' | 'gl' | 'it' | 'fr' | 'de';
  product: Product | null;
  onSaved?: () => void;
}

export function RecipeModal({
  open,
  onClose,
  venueId,
  defaultLang,
  product,
  onSaved,
}: RecipeModalProps) {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [rows, setRows] = useState<Array<{ inventory_item_id: string; quantity: number }>>([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [qtyInput, setQtyInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !product) return;
    let active = true;
    async function load() {
      if (!product) return;
      const [inv, ings] = await Promise.all([
        listInventory(venueId),
        listProductIngredients(product.id),
      ]);
      if (!active) return;
      setInventory(inv);
      setRows(
        ings.map((i) => ({
          inventory_item_id: i.inventory_item_id,
          quantity: i.quantity,
        })),
      );
      setError(null);
      setQtyInput('');
    }
    load();
    return () => {
      active = false;
    };
  }, [open, product, venueId]);

  const usedIds = new Set(rows.map((r) => r.inventory_item_id));
  const availableItems = inventory.filter((i) => !usedIds.has(i.id));

  const handleAdd = async () => {
    if (!product) return;
    const targetId = selectedItemId || availableItems[0]?.id;
    const qty = Number(qtyInput.replace(',', '.'));
    if (!targetId || !(qty > 0)) {
      setError('Elige un insumo y escribe una cantidad mayor que cero.');
      return;
    }
    setError(null);
    const next = [...rows, { inventory_item_id: targetId, quantity: qty }];
    setRows(next);
    setQtyInput('');
    setSelectedItemId('');
    await setProductIngredients(product.id, next);
    onSaved?.();
  };

  const handleRemove = async (itemId: string) => {
    if (!product) return;
    const next = rows.filter((r) => r.inventory_item_id !== itemId);
    setRows(next);
    await setProductIngredients(product.id, next);
    onSaved?.();
  };

  const productName = product ? getLocalizedText(product.name_i18n, defaultLang) : '';

  return (
    <Modal open={open && Boolean(product)} onClose={onClose} title={`Receta: ${productName}`}>
      <div className="space-y-4">
        <p className="text-xs text-[var(--serf-mut)]">
          Insumos que gasta una unidad de este producto. Se descuentan del stock cuando el pedido
          pasa a &quot;Servido&quot;.
        </p>

        {rows.length === 0 ? (
          <p className="rounded-lg bg-[var(--serf-bg)] px-3 py-3 text-center text-xs text-[var(--serf-mut)]">
            Aún sin ingredientes: este producto no descuenta stock.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--serf-line)] rounded-lg border border-[var(--serf-line)]">
            {rows.map((row) => {
              const item = inventory.find((i) => i.id === row.inventory_item_id);
              return (
                <li
                  key={row.inventory_item_id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                >
                  <span>
                    <strong>{item?.name ?? 'Insumo'}</strong> · {row.quantity} {item?.unit ?? ''}
                  </span>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => handleRemove(row.inventory_item_id)}
                  >
                    Quitar
                  </Button>
                </li>
              );
            })}
          </ul>
        )}

        {availableItems.length > 0 ? (
          <div className="space-y-2 border-t border-[var(--serf-line)] pt-3">
            <p className="text-xs font-semibold">Añadir insumo</p>
            {error ? <p className="text-xs text-[var(--serf-bad)]">{error}</p> : null}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Select
                value={selectedItemId || availableItems[0]?.id || ''}
                onChange={(e) => setSelectedItemId(e.target.value)}
              >
                {availableItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.unit})
                  </option>
                ))}
              </Select>
              <Input
                type="text"
                inputMode="decimal"
                placeholder="Ej. 0,3"
                value={qtyInput}
                onChange={(e) => setQtyInput(e.target.value)}
              />
            </div>
            <Button size="sm" variant="primary" onClick={handleAdd}>
              + Añadir a receta
            </Button>
          </div>
        ) : (
          <p className="text-xs text-[var(--serf-mut)]">
            {inventory.length === 0
              ? 'Primero crea insumos en la pestaña Inventario.'
              : 'Ya están todos tus insumos en esta receta.'}
          </p>
        )}

        <div className="flex justify-end pt-1">
          <Button onClick={onClose}>Cerrar</Button>
        </div>
      </div>
    </Modal>
  );
}
