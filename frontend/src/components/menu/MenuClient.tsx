'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import type { Category, MenuLanguage, PaymentMethod, Product, Venue } from '@/domain/types';
import {
  VENUE_FONT_STACKS,
  getContrastColor,
  getLocalizedText,
  isValidHex,
} from '@/domain/formatters';
import { getMenuDict } from '@/i18n/menu-dict';
import { getTableByCode, getVenueBySlug } from '@/services/venue.service';
import { listCategories, listProducts } from '@/services/menu.service';
import { createOrder } from '@/services/orders.service';
import { useCart } from '@/stores/cart.store';
import { MenuHeader } from '@/components/menu/MenuHeader';
import { ProductCard } from '@/components/menu/ProductCard';
import { CartBar } from '@/components/menu/CartBar';
import { CartSheet } from '@/components/menu/CartSheet';
import { ReservationSheet } from '@/components/menu/ReservationSheet';
import { OrderStatusSheet } from '@/components/menu/OrderStatusSheet';

export function MenuClient() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = params?.slug ?? '';
  const tableCode = searchParams.get('t');
  const orderFromQuery = searchParams.get('order');

  const [loading, setLoading] = useState(true);
  const [venue, setVenue] = useState<Venue | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [tableLabel, setTableLabel] = useState<string | null>(null);
  const [lang, setLang] = useState<MenuLanguage>('es');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [notes, setNotes] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [resOpen, setResOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(orderFromQuery);

  const cart = useCart();

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      const foundVenue = await getVenueBySlug(slug);
      if (!mounted) return;
      if (!foundVenue) {
        setVenue(null);
        setLoading(false);
        return;
      }

      const [cats, prods, table] = await Promise.all([
        listCategories(foundVenue.id),
        listProducts(foundVenue.id),
        tableCode ? getTableByCode(foundVenue.id, tableCode) : Promise.resolve(null),
      ]);

      if (!mounted) return;
      setVenue(foundVenue);
      setCategories(cats);
      setProducts(prods);
      setTableLabel(table?.label ?? null);

      const browserLang = (navigator.language || 'es').slice(0, 2) as MenuLanguage;
      setLang(
        foundVenue.languages.includes(browserLang) ? browserLang : foundVenue.default_language,
      );
      setPaymentMethod(foundVenue.accepts_cash ? 'cash' : 'card');
      setLoading(false);
    }

    if (slug) {
      load();
    } else {
      setLoading(false);
    }
    return () => {
      mounted = false;
    };
  }, [slug, tableCode]);

  const themeStyle = useMemo<CSSProperties>(() => {
    if (!venue) return {};
    const th = venue.theme ?? {};
    const primary = isValidHex(th.primary) ? th.primary : '#1f6feb';
    const bg = isValidHex(th.background) ? th.background : '#ffffff';
    const fg = isValidHex(th.text) ? th.text : '#1c1b1a';
    const font = th.font && VENUE_FONT_STACKS[th.font] ? VENUE_FONT_STACKS[th.font] : VENUE_FONT_STACKS.sans;

    return {
      '--serf-primary': primary,
      '--serf-on-primary': getContrastColor(primary),
      '--serf-bg': bg,
      '--serf-fg': fg,
      '--serf-mut': `color-mix(in srgb, ${fg} 62%, ${bg})`,
      '--serf-line': `color-mix(in srgb, ${fg} 14%, ${bg})`,
      '--serf-card': `color-mix(in srgb, ${fg} 6%, ${bg})`,
      fontFamily: font,
    } as CSSProperties;
  }, [venue]);

  const dict = getMenuDict(lang);

  const groupedProducts = useMemo(() => {
    if (!venue) return [];
    const groups = categories
      .map((cat) => ({
        id: cat.id,
        name: getLocalizedText(cat.name_i18n, lang, venue.default_language),
        items: products.filter((p) => p.category_id === cat.id),
      }))
      .filter((g) => g.items.length > 0);

    const uncategorized = products.filter((p) => !p.category_id);
    if (uncategorized.length > 0) {
      groups.push({ id: 'uncategorized', name: '', items: uncategorized });
    }
    return groups;
  }, [categories, products, lang, venue]);

  const handleSubmitOrder = async () => {
    if (!venue || cart.lines.length === 0) return;
    setSubmitting(true);
    try {
      const order = await createOrder({
        venue_id: venue.id,
        table_code: tableCode,
        order_type: 'dine_in',
        payment_method: paymentMethod,
        notes,
        language: lang,
        items: cart.lines.map((l) => ({
          product_id: l.product.id,
          product_name: getLocalizedText(l.product.name_i18n, venue.default_language),
          unit_price: l.product.price,
          quantity: l.qty,
        })),
      });
      cart.clear();
      setNotes('');
      setCartOpen(false);
      setActiveOrderId(order.id);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-sm text-neutral-500">
        Cargando carta…
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-4 text-center">
        <p className="text-base text-neutral-600">Local no encontrado.</p>
        <Link href="/" className="text-sm font-medium text-blue-600 underline">
          Volver al inicio
        </Link>
      </div>
    );
  }

  return (
    <div
      style={themeStyle}
      className="min-h-screen bg-[var(--serf-bg)] pb-24 text-[var(--serf-fg)]"
    >
      <MenuHeader
        venue={venue}
        lang={lang}
        dict={dict}
        tableLabel={tableLabel}
        onChangeLang={setLang}
        onOpenReservation={() => setResOpen(true)}
      />

      <main className="mx-auto max-w-[640px] px-4">
        {!tableLabel ? (
          <p className="py-6 text-center text-sm text-[var(--serf-mut)]">{dict.noTable}</p>
        ) : null}

        {products.length > 0 ? (
          <p className="mt-3.5 rounded-xl bg-[var(--serf-card)] px-3 py-2.5 text-xs leading-relaxed">
            {dict.algNote}
          </p>
        ) : (
          <p className="py-10 text-center text-sm text-[var(--serf-mut)]">{dict.none}</p>
        )}

        {groupedProducts.map((group) => (
          <section key={group.id}>
            {group.name ? (
              <h2 className="mt-7 mb-2 border-b-2 border-[var(--serf-primary)] pb-1.5 text-xl font-bold">
                {group.name}
              </h2>
            ) : null}
            <div>
              {group.items.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  venue={venue}
                  lang={lang}
                  dict={dict}
                  canOrder={Boolean(tableLabel)}
                  onAdd={cart.add}
                />
              ))}
            </div>
          </section>
        ))}

        <footer className="py-6 text-center">
          <Link
            href={`/menu/${encodeURIComponent(venue.slug)}/privacy?l=${lang}`}
            className="text-xs text-[var(--serf-mut)] underline"
          >
            {dict.priv}
          </Link>
        </footer>
      </main>

      <CartBar
        count={cart.count}
        total={cart.total}
        venue={venue}
        lang={lang}
        dict={dict}
        onOpen={() => setCartOpen(true)}
      />

      <CartSheet
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        venue={venue}
        lang={lang}
        dict={dict}
        lines={cart.lines}
        total={cart.total}
        notes={notes}
        paymentMethod={paymentMethod}
        submitting={submitting}
        onNotesChange={setNotes}
        onPaymentMethodChange={setPaymentMethod}
        onIncrement={cart.increment}
        onDecrement={cart.decrement}
        onSubmit={handleSubmitOrder}
      />

      <ReservationSheet
        open={resOpen}
        onClose={() => setResOpen(false)}
        venue={venue}
        lang={lang}
        dict={dict}
      />

      <OrderStatusSheet
        orderId={activeOrderId}
        dict={dict}
        onClose={() => setActiveOrderId(null)}
      />
    </div>
  );
}
