'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { InventoryItem, Product } from '@/domain/types';
import {
  adjustInventoryStock,
  listInventory,
  upsertInventoryItem,
} from '@/services/inventory.service';
import { listProducts } from '@/services/menu.service';
import { getLocalizedText } from '@/domain/formatters';
import { usePanel } from '@/components/panel/PanelProvider';
import { RecipeModal } from '@/components/panel/RecipeModal';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

export default function InventoryPage() {
  const { venue, dict } = usePanel();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal crear/editar insumo
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('ud');
  const [stock, setStock] = useState('0');
  const [minStock, setMinStock] = useState('0');
  const [formErr, setFormErr] = useState<string | null>(null);

  // Modal entrada / ajuste de stock
  const [qtyModal, setQtyModal] = useState<{
    item: InventoryItem;
    mode: 'add' | 'set';
  } | null>(null);
  const [qtyValue, setQtyValue] = useState('');
  const [qtyErr, setQtyErr] = useState<string | null>(null);

  // Modal receta
  const [recipeProduct, setRecipeProduct] = useState<Product | null>(null);

  const reload = useCallback(async () => {
    if (!venue) return;
    const [inv, prods] = await Promise.all([listInventory(venue.id), listProducts(venue.id)]);
    setItems(inv);
    setProducts(prods);
    setLoading(false);
  }, [venue]);

  useEffect(() => {
    reload();
  }, [reload]);

  if (!venue) return null;

  const openItemModal = (item?: InventoryItem) => {
    setEditingItem(item ?? null);
    setName(item?.name ?? '');
    setUnit(item?.unit ?? 'ud');
    setStock(item ? String(item.stock) : '0');
    setMinStock(item ? String(item.min_stock) : '0');
    setFormErr(null);
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e: FormEvent) => {
    e.preventDefault();
    const s = Number(stock.replace(',', '.'));
    const m = Number(minStock.replace(',', '.'));
    if (!name.trim() || Number.isNaN(s) || s < 0 || Number.isNaN(m) || m < 0) {
      setFormErr('Revisa el nombre y las cantidades.');
      return;
    }
    await upsertInventoryItem(venue.id, {
      id: editingItem?.id,
      name: name.trim(),
      unit: unit.trim() || 'ud',
      stock: s,
      min_stock: m,
    });
    setItemModalOpen(false);
    await reload();
  };

  const openQtyModal = (item: InventoryItem, mode: 'add' | 'set') => {
    setQtyModal({ item, mode });
    setQtyValue(mode === 'set' ? String(item.stock) : '');
    setQtyErr(null);
  };

  const handleSaveQty = async (e: FormEvent) => {
    e.preventDefault();
    if (!qtyModal) return;
    const val = Number(qtyValue.replace(',', '.'));
    if (Number.isNaN(val) || val < 0 || (qtyModal.mode === 'add' && val <= 0)) {
      setQtyErr('Escribe una cantidad válida.');
      return;
    }
    const nextStock = qtyModal.mode === 'add' ? qtyModal.item.stock + val : val;
    await adjustInventoryStock(qtyModal.item.id, nextStock);
    setQtyModal(null);
    await reload();
  };

  const lowStockCount = items.filter((i) => i.stock <= i.min_stock).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold">{dict.nav.inventory}</h1>
          {lowStockCount > 0 ? (
            <Badge tone="danger">{lowStockCount} con stock bajo</Badge>
          ) : (
            <Badge tone="success">Stock OK</Badge>
          )}
        </div>
        <Button size="sm" variant="primary" onClick={() => openItemModal()}>
          + Nuevo insumo
        </Button>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-[var(--serf-mut)]">Cargando inventario…</p>
      ) : items.length === 0 ? (
        <Card className="py-10 text-center text-sm text-[var(--serf-mut)]">
          Todavía no hay insumos. Añade materias primas (ej. Café en grano, Cerveza de barril) para
          vincularlas a tus productos.
        </Card>
      ) : (
        <Card className="divide-y divide-[var(--serf-line)]">
          {items.map((item) => {
            const isLow = item.stock <= item.min_stock;
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{item.name}</span>
                    {isLow ? <Badge tone="danger">Stock bajo</Badge> : null}
                  </div>
                  <p className="text-sm text-[var(--serf-mut)]">
                    Actual: <strong>{item.stock}</strong> {item.unit} · Mínimo: {item.min_stock}{' '}
                    {item.unit}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="primary" onClick={() => openQtyModal(item, 'add')}>
                    + Entrada
                  </Button>
                  <Button size="sm" onClick={() => openQtyModal(item, 'set')}>
                    Ajustar
                  </Button>
                  <Button size="sm" onClick={() => openItemModal(item)}>
                    {dict.common.edit}
                  </Button>
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {/* Acceso rápido a recetas por producto */}
      <Card className="space-y-3">
        <div>
          <h2 className="text-base font-bold">Recetas por producto</h2>
          <p className="text-xs text-[var(--serf-mut)]">
            Define qué insumos descuenta cada plato o bebida al pasar un pedido a &quot;Servido&quot;.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {products.map((prod) => (
            <Button key={prod.id} size="sm" onClick={() => setRecipeProduct(prod)}>
              {getLocalizedText(prod.name_i18n, venue.default_language)}
            </Button>
          ))}
        </div>
      </Card>

      {/* Modal crear/editar insumo */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? 'Editar insumo' : 'Nuevo insumo'}
      >
        <form onSubmit={handleSaveItem} className="space-y-3">
          {formErr ? <p className="text-sm text-[var(--serf-bad)]">{formErr}</p> : null}
          <div>
            <label className="mb-1 block text-sm font-medium">Nombre (p. ej. Café en grano)</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Unidad</label>
              <Input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="kg, l, ud"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Stock actual</label>
              <Input
                type="text"
                inputMode="decimal"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Aviso mínimo</label>
              <Input
                type="text"
                inputMode="decimal"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setItemModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit" variant="primary">
              {dict.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal entrada / ajuste */}
      <Modal
        open={Boolean(qtyModal)}
        onClose={() => setQtyModal(null)}
        title={
          qtyModal
            ? qtyModal.mode === 'add'
              ? `Entrada de ${qtyModal.item.name}`
              : `Ajustar stock de ${qtyModal.item.name}`
            : ''
        }
      >
        <form onSubmit={handleSaveQty} className="space-y-3">
          {qtyErr ? <p className="text-sm text-[var(--serf-bad)]">{qtyErr}</p> : null}
          <div>
            <label className="mb-1 block text-sm font-medium">
              {qtyModal?.mode === 'add'
                ? `Cantidad que entra (${qtyModal.item.unit})`
                : `Stock real actual (${qtyModal?.item.unit})`}
            </label>
            <Input
              type="text"
              inputMode="decimal"
              value={qtyValue}
              onChange={(e) => setQtyValue(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setQtyModal(null)}>{dict.common.cancel}</Button>
            <Button type="submit" variant="primary">
              {dict.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      <RecipeModal
        open={Boolean(recipeProduct)}
        onClose={() => setRecipeProduct(null)}
        venueId={venue.id}
        defaultLang={venue.default_language}
        product={recipeProduct}
      />
    </div>
  );
}
