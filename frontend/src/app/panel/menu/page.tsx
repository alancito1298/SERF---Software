'use client';

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { AllergenKey, Category, I18nText, Product } from '@/domain/types';
import { ALLERGEN_KEYS, getAllergenName } from '@/domain/allergens';
import { formatMoney, getLocalizedText } from '@/domain/formatters';
import { resizeImageToDataUrl, safeImageSrc } from '@/domain/image-utils';
import {
  deleteCategory,
  deleteProduct,
  listCategories,
  listProducts,
  toggleProductAvailable,
  upsertCategory,
  upsertProduct,
} from '@/services/menu.service';
import { usePanel } from '@/components/panel/PanelProvider';
import { RecipeModal } from '@/components/panel/RecipeModal';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

export default function MenuManagementPage() {
  const { venue, dict, lang } = usePanel();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Modales
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catNames, setCatNames] = useState<I18nText>({});
  const [catErr, setCatErr] = useState<string | null>(null);

  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [prodCatId, setProdCatId] = useState<string>('');
  const [prodPrice, setProdPrice] = useState<string>('');
  const [prodNames, setProdNames] = useState<I18nText>({});
  const [prodDescs, setProdDescs] = useState<I18nText>({});
  const [prodImage, setProdImage] = useState<string | null>(null);
  const [prodAllergens, setProdAllergens] = useState<AllergenKey[]>([]);
  const [prodTraces, setProdTraces] = useState<AllergenKey[]>([]);
  const [prodAllergenInfo, setProdAllergenInfo] = useState<boolean>(true);
  const [prodErr, setProdErr] = useState<string | null>(null);

  const [recipeProduct, setRecipeProduct] = useState<Product | null>(null);

  const locale = lang === 'en' ? 'en-US' : lang === 'it' ? 'it-IT' : 'es-ES';

  const reload = useCallback(async () => {
    if (!venue) return;
    const [c, p] = await Promise.all([listCategories(venue.id), listProducts(venue.id)]);
    setCategories(c);
    setProducts(p);
    setLoading(false);
  }, [venue]);

  useEffect(() => {
    reload();
  }, [reload]);

  if (!venue) return null;

  const openCatModal = (cat?: Category) => {
    setEditingCat(cat ?? null);
    setCatNames(cat ? { ...cat.name_i18n } : {});
    setCatErr(null);
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    const mainName = (catNames[venue.default_language] || '').trim();
    if (!mainName) {
      setCatErr(`Escribe el nombre en el idioma principal (${venue.default_language.toUpperCase()}).`);
      return;
    }
    const cleanI18n: I18nText = {};
    for (const l of venue.languages) {
      const val = (catNames[l] || '').trim();
      if (val) cleanI18n[l] = val;
    }
    await upsertCategory(venue.id, {
      id: editingCat?.id,
      name_i18n: cleanI18n,
    });
    setCatModalOpen(false);
    await reload();
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!window.confirm('¿Borrar la categoría? Sus productos quedarán sin categoría.')) return;
    await deleteCategory(venue.id, cat.id);
    await reload();
  };

  const openProdModal = (prod?: Product) => {
    setEditingProd(prod ?? null);
    setProdCatId(prod?.category_id ?? categories[0]?.id ?? '');
    setProdPrice(prod ? String(prod.price) : '');
    setProdNames(prod ? { ...prod.name_i18n } : {});
    setProdDescs(prod ? { ...prod.description_i18n } : {});
    setProdImage(prod?.image_url ?? null);
    setProdAllergens(prod ? [...prod.allergens] : []);
    setProdTraces(prod ? [...prod.traces] : []);
    setProdAllergenInfo(prod ? prod.allergen_info : true);
    setProdErr(null);
    setProdModalOpen(true);
  };

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file, 720, 0.82);
      setProdImage(dataUrl);
    } catch (err) {
      setProdErr(err instanceof Error ? err.message : 'Error al procesar imagen.');
    }
  };

  const toggleAllergen = (key: AllergenKey, list: 'allergens' | 'traces') => {
    if (list === 'allergens') {
      setProdAllergens((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
      );
    } else {
      setProdTraces((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
      );
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    const mainName = (prodNames[venue.default_language] || '').trim();
    const parsedPrice = Number(prodPrice.replace(',', '.'));
    if (!mainName) {
      setProdErr(`Escribe el nombre en el idioma principal (${venue.default_language.toUpperCase()}).`);
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setProdErr('Escribe un precio válido.');
      return;
    }

    const cleanNames: I18nText = {};
    const cleanDescs: I18nText = {};
    for (const l of venue.languages) {
      const n = (prodNames[l] || '').trim();
      const d = (prodDescs[l] || '').trim();
      if (n) cleanNames[l] = n;
      if (d) cleanDescs[l] = d;
    }

    await upsertProduct(venue.id, {
      id: editingProd?.id,
      category_id: prodCatId || null,
      name_i18n: cleanNames,
      description_i18n: cleanDescs,
      price: Number(parsedPrice.toFixed(2)),
      image_url: prodImage,
      allergens: prodAllergens,
      traces: prodTraces,
      allergen_info: prodAllergenInfo,
    });
    setProdModalOpen(false);
    await reload();
  };

  const handleToggleAvailable = async (prod: Product) => {
    await toggleProductAvailable(venue.id, prod.id, !prod.available);
    await reload();
  };

  const handleDeleteProduct = async (prod: Product) => {
    const name = getLocalizedText(prod.name_i18n, venue.default_language);
    if (!window.confirm(`¿Borrar "${name}"?`)) return;
    await deleteProduct(venue.id, prod.id);
    await reload();
  };

  const groups = [
    ...categories.map((cat) => ({
      category: cat,
      title: getLocalizedText(cat.name_i18n, venue.default_language),
      items: products.filter((p) => p.category_id === cat.id),
    })),
    ...(products.some((p) => !p.category_id)
      ? [
          {
            category: null,
            title: 'Sin categoría',
            items: products.filter((p) => !p.category_id),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold">{dict.nav.menu}</h1>
          <Badge tone="neutral">{products.length} productos</Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => openCatModal()}>
            + Categoría
          </Button>
          <Button size="sm" variant="primary" onClick={() => openProdModal()}>
            + Producto
          </Button>
        </div>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-[var(--serf-mut)]">Cargando menú…</p>
      ) : groups.length === 0 ? (
        <Card className="py-12 text-center text-sm text-[var(--serf-mut)]">
          Empieza creando una categoría y tus primeros productos.
        </Card>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <Card key={group.category?.id ?? 'none'} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--serf-line)] pb-2.5">
                <h2 className="text-base font-bold">{group.title}</h2>
                {group.category ? (
                  <div className="flex gap-1.5">
                    <Button size="sm" onClick={() => openCatModal(group.category!)}>
                      {dict.common.edit}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDeleteCategory(group.category!)}
                    >
                      {dict.common.delete}
                    </Button>
                  </div>
                ) : null}
              </div>

              {group.items.length === 0 ? (
                <p className="py-2 text-sm text-[var(--serf-mut)]">Sin productos.</p>
              ) : (
                <div className="divide-y divide-[var(--serf-line)]">
                  {group.items.map((prod) => {
                    const name = getLocalizedText(prod.name_i18n, venue.default_language);
                    const img = safeImageSrc(prod.image_url);
                    return (
                      <div
                        key={prod.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          {img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={img}
                              alt={name}
                              className="h-11 w-11 flex-none rounded-lg object-cover"
                            />
                          ) : null}
                          <div className="min-w-0">
                            <div
                              className={[
                                'truncate text-sm font-semibold',
                                !prod.available ? 'line-through opacity-50' : '',
                              ].join(' ')}
                            >
                              {name}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--serf-mut)]">
                              <span>
                                {formatMoney(prod.price, venue.currency, venue.locale || locale)}
                              </span>
                              {prod.allergens.length > 0 ? (
                                <Badge tone="warning">
                                  {prod.allergens.length} alérgeno(s)
                                </Badge>
                              ) : null}
                              {!prod.available ? <Badge tone="danger">Agotado</Badge> : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <Button size="sm" onClick={() => handleToggleAvailable(prod)}>
                            {prod.available ? 'Marcar agotado' : 'Disponible'}
                          </Button>
                          <Button size="sm" onClick={() => setRecipeProduct(prod)}>
                            Receta
                          </Button>
                          <Button size="sm" onClick={() => openProdModal(prod)}>
                            {dict.common.edit}
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleDeleteProduct(prod)}
                          >
                            {dict.common.delete}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Modal Categoría */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Editar categoría' : 'Nueva categoría'}
      >
        <form onSubmit={handleSaveCategory} className="space-y-3">
          {catErr ? <p className="text-sm text-[var(--serf-bad)]">{catErr}</p> : null}
          {venue.languages.map((l) => (
            <div key={l}>
              <label className="mb-1 block text-sm font-medium">
                Nombre ({l.toUpperCase()}){l === venue.default_language ? ' *' : ''}
              </label>
              <Input
                value={catNames[l] ?? ''}
                onChange={(e) => setCatNames((prev) => ({ ...prev, [l]: e.target.value }))}
              />
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setCatModalOpen(false)}>{dict.common.cancel}</Button>
            <Button type="submit" variant="primary">
              {dict.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Producto */}
      <Modal
        open={prodModalOpen}
        onClose={() => setProdModalOpen(false)}
        title={editingProd ? 'Editar producto' : 'Nuevo producto'}
      >
        <form onSubmit={handleSaveProduct} className="space-y-3">
          {prodErr ? <p className="text-sm text-[var(--serf-bad)]">{prodErr}</p> : null}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Categoría</label>
              <Select value={prodCatId} onChange={(e) => setProdCatId(e.target.value)}>
                <option value="">Sin categoría</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getLocalizedText(c.name_i18n, venue.default_language)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Precio ({venue.currency})</label>
              <Input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
              />
            </div>
          </div>

          {venue.languages.map((l) => (
            <div key={l} className="space-y-1.5 rounded-lg border border-[var(--serf-line)] p-2.5">
              <div className="text-xs font-bold uppercase text-[var(--serf-mut)]">
                Idioma {l} {l === venue.default_language ? '(principal *)' : ''}
              </div>
              <Input
                placeholder={`Nombre (${l.toUpperCase()})`}
                value={prodNames[l] ?? ''}
                onChange={(e) => setProdNames((prev) => ({ ...prev, [l]: e.target.value }))}
              />
              <Textarea
                rows={2}
                placeholder={`Descripción (${l.toUpperCase()}, opcional)`}
                value={prodDescs[l] ?? ''}
                onChange={(e) => setProdDescs((prev) => ({ ...prev, [l]: e.target.value }))}
              />
            </div>
          ))}

          {/* Foto local */}
          <div className="space-y-2 rounded-lg border border-[var(--serf-line)] p-2.5">
            <label className="block text-xs font-bold uppercase text-[var(--serf-mut)]">
              Foto del plato
            </label>
            {prodImage ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={prodImage}
                  alt="Vista previa"
                  className="h-16 w-16 rounded-lg object-cover"
                />
                <Button size="sm" variant="danger" onClick={() => setProdImage(null)}>
                  Quitar foto
                </Button>
              </div>
            ) : null}
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="block w-full text-xs"
            />
          </div>

          {/* Alérgenos UE */}
          <div className="space-y-2 rounded-lg border border-[var(--serf-line)] p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[var(--serf-mut)]">
                Alérgenos (14 UE)
              </span>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={prodAllergenInfo}
                  onChange={(e) => setProdAllergenInfo(e.target.checked)}
                />
                Revisados
              </label>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium">Contiene:</p>
              <div className="flex flex-wrap gap-1.5">
                {ALLERGEN_KEYS.map((key) => {
                  const active = prodAllergens.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleAllergen(key, 'allergens')}
                      className={[
                        'cursor-pointer rounded-full border px-2 py-0.5 text-xs transition',
                        active
                          ? 'border-amber-700 bg-amber-100 font-semibold text-amber-950'
                          : 'border-[var(--serf-line)] bg-[var(--serf-card)] text-[var(--serf-mut)]',
                      ].join(' ')}
                    >
                      {getAllergenName(key, 'es')}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1 pt-1">
              <p className="text-xs font-medium text-[var(--serf-mut)]">Puede contener trazas:</p>
              <div className="flex flex-wrap gap-1.5">
                {ALLERGEN_KEYS.map((key) => {
                  const active = prodTraces.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleAllergen(key, 'traces')}
                      className={[
                        'cursor-pointer rounded-full border px-2 py-0.5 text-xs transition',
                        active
                          ? 'border-neutral-800 bg-neutral-200 font-semibold text-neutral-900'
                          : 'border-[var(--serf-line)] bg-[var(--serf-card)] text-[var(--serf-mut)]',
                      ].join(' ')}
                    >
                      {getAllergenName(key, 'es')}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setProdModalOpen(false)}>{dict.common.cancel}</Button>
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
