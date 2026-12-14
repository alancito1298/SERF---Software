'use client';

import { useState } from 'react';
import { resetMockDb } from '@/services/mock-db';
import { Button } from '@/components/ui/Button';

export function ResetDemoButton() {
  const [done, setDone] = useState(false);

  const handleReset = () => {
    resetMockDb();
    setDone(true);
    window.setTimeout(() => setDone(false), 2000);
  };

  return (
    <Button size="sm" variant="secondary" onClick={handleReset}>
      {done ? 'Datos restaurados ✓' : 'Restaurar datos demo'}
    </Button>
  );
}
