'use client';

import { useCallback, useMemo, useState } from 'react';
import type { Product } from '@/domain/types';

export interface CartLine {
  product: Product;
  qty: number;
}

export function useCart() {
  const [lines, setLines] = useState<CartLine[]>([]);

  const add = useCallback((product: Product) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        return prev.map((l) =>
          l.product.id === product.id ? { ...l, qty: Math.min(l.qty + 1, 50) } : l,
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  }, []);

  const decrement = useCallback((productId: string) => {
    setLines((prev) =>
      prev
        .map((l) => (l.product.id === productId ? { ...l, qty: l.qty - 1 } : l))
        .filter((l) => l.qty > 0),
    );
  }, []);

  const increment = useCallback((productId: string) => {
    setLines((prev) =>
      prev.map((l) =>
        l.product.id === productId ? { ...l, qty: Math.min(l.qty + 1, 50) } : l,
      ),
    );
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const count = useMemo(() => lines.reduce((sum, l) => sum + l.qty, 0), [lines]);
  const total = useMemo(
    () => lines.reduce((sum, l) => sum + l.qty * l.product.price, 0),
    [lines],
  );

  return { lines, count, total, add, increment, decrement, clear };
}
