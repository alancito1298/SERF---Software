import type { MockDatabase } from '@/domain/types';
import { INITIAL_MOCK_DB } from '@/mocks/seed';

const STORAGE_KEY = 'serf_mock_db_v1';

function cloneSeed(): MockDatabase {
  return JSON.parse(JSON.stringify(INITIAL_MOCK_DB)) as MockDatabase;
}

export function readMockDb(): MockDatabase {
  if (typeof window === 'undefined') {
    return cloneSeed();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = cloneSeed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as MockDatabase;
  } catch {
    return cloneSeed();
  }
}

export function writeMockDb(db: MockDatabase): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignorar errores de cuota de localStorage en modo demo
  }
}

export function resetMockDb(): MockDatabase {
  const seed = cloneSeed();
  writeMockDb(seed);
  return seed;
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
