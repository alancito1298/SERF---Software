'use client';

import type { MockUser } from '@/domain/types';
import { DEMO_VENUE_ID } from '@/mocks/seed';

const AUTH_KEY = 'serf_mock_auth_v1';

export const DEFAULT_DEMO_USER: MockUser = {
  id: 'demo-owner-001',
  email: 'demo@serf.app',
  venue_id: DEMO_VENUE_ID,
};

export function getMockSession(): MockUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MockUser;
  } catch {
    return null;
  }
}

export function setMockSession(user: MockUser | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!user) {
      window.localStorage.removeItem(AUTH_KEY);
    } else {
      window.localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    }
  } catch {
    // noop
  }
}
