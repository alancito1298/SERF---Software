import { Suspense } from 'react';
import { MenuClient } from '@/components/menu/MenuClient';

export default function VenueMenuPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm text-neutral-500">
          …
        </div>
      }
    >
      <MenuClient />
    </Suspense>
  );
}
