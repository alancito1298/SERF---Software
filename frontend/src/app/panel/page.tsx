'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function PanelIndexPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/panel/orders');
  }, [router]);
  return null;
}
