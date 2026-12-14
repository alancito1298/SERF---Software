'use client';

import type { MenuLanguage, Product, Venue } from '@/domain/types';
import type { MenuDictionary } from '@/i18n/menu-dict';
import { getAllergenName } from '@/domain/allergens';
import { formatMoney, getLocalizedText } from '@/domain/formatters';
import { safeImageSrc } from '@/domain/image-utils';

interface ProductCardProps {
  product: Product;
  venue: Venue;
  lang: MenuLanguage;
  dict: MenuDictionary;
  canOrder: boolean;
  onAdd: (product: Product) => void;
}

export function ProductCard({
  product,
  venue,
  lang,
  dict,
  canOrder,
  onAdd,
}: ProductCardProps) {
  const name = getLocalizedText(product.name_i18n, lang, venue.default_language);
  const desc = getLocalizedText(product.description_i18n, lang, venue.default_language);
  const imageUrl = safeImageSrc(product.image_url);

  const hasAllergens = product.allergens.length > 0;
  const hasTraces = product.traces.length > 0;

  return (
    <div
      className={[
        'flex items-start gap-3 border-b border-[var(--serf-line)] py-3.5',
        !product.available ? 'opacity-50' : '',
      ].join(' ')}
    >
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          className="h-[84px] w-[84px] flex-none rounded-xl object-cover"
        />
      ) : null}

      <div className="min-w-0 flex-1">
        <div className="font-semibold leading-snug">{name}</div>
        {desc ? (
          <p className="mt-0.5 text-sm text-[var(--serf-mut)]">{desc}</p>
        ) : null}
        {!product.available ? (
          <p className="mt-1 text-xs font-medium text-[var(--serf-mut)]">{dict.soldOut}</p>
        ) : null}

        <div className="mt-1 space-y-0.5 text-xs">
          {!product.allergen_info && !hasAllergens && !hasTraces ? (
            <p className="text-[var(--serf-mut)]">{dict.algAsk}</p>
          ) : (
            <>
              {hasAllergens ? (
                <p>
                  <strong className="font-semibold">{dict.contains} </strong>
                  {product.allergens.map((k) => getAllergenName(k, lang)).join(', ')}
                </p>
              ) : null}
              {hasTraces ? (
                <p className="text-[var(--serf-mut)]">
                  {dict.traces}{' '}
                  {product.traces.map((k) => getAllergenName(k, lang)).join(', ')}
                </p>
              ) : null}
              {!hasAllergens && !hasTraces ? (
                <p className="text-[var(--serf-mut)]">{dict.algNone}</p>
              ) : null}
            </>
          )}
        </div>
      </div>

      <div className="whitespace-nowrap pt-0.5 text-sm font-semibold">
        {formatMoney(product.price, venue.currency, venue.locale || lang)}
      </div>

      {canOrder && product.available ? (
        <button
          type="button"
          aria-label={`${dict.add} ${name}`}
          onClick={() => onAdd(product)}
          className="flex h-9 w-9 flex-none cursor-pointer items-center justify-center rounded-xl bg-[var(--serf-primary)] text-xl leading-none font-medium text-[var(--serf-on-primary)] hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--serf-fg)]"
        >
          +
        </button>
      ) : null}
    </div>
  );
}
