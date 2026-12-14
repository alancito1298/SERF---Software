'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { MockUser, PanelLanguage, Venue } from '@/domain/types';
import { getPanelDict, type PanelDictionary } from '@/i18n/panel-dict';
import { getVenueById } from '@/services/venue.service';
import { getMockSession, setMockSession } from '@/stores/auth.store';

const LANG_KEY = 'serf_lang';

interface PanelContextValue {
  lang: PanelLanguage;
  setLang: (lang: PanelLanguage) => void;
  dict: PanelDictionary;
  user: MockUser | null;
  venue: Venue | null;
  ready: boolean;
  loginAs: (user: MockUser) => Promise<void>;
  logout: () => void;
  refreshVenue: () => Promise<void>;
}

const PanelContext = createContext<PanelContextValue | null>(null);

function detectInitialLang(): PanelLanguage {
  if (typeof window === 'undefined') return 'es';
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === 'es' || saved === 'en' || saved === 'it') return saved;
  } catch {
    // noop
  }
  const nav = (navigator.language || 'es').slice(0, 2);
  if (nav === 'es' || nav === 'en' || nav === 'it') return nav;
  return 'es';
}

export function PanelProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<PanelLanguage>('es');
  const [user, setUser] = useState<MockUser | null>(null);
  const [venue, setVenue] = useState<Venue | null>(null);
  const [ready, setReady] = useState(false);

  const loadVenueForUser = useCallback(async (u: MockUser | null) => {
    if (!u?.venue_id) {
      setVenue(null);
      return;
    }
    const found = await getVenueById(u.venue_id);
    setVenue(found);
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      const initialLang = detectInitialLang();
      const session = getMockSession();
      if (!active) return;
      setLangState(initialLang);
      setUser(session);
      await loadVenueForUser(session);
      if (active) setReady(true);
    }
    init();
    return () => {
      active = false;
    };
  }, [loadVenueForUser]);

  const setLang = useCallback((next: PanelLanguage) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      document.documentElement.lang = next;
      try {
        window.localStorage.setItem(LANG_KEY, next);
      } catch {
        // noop
      }
    }
  }, []);

  const loginAs = useCallback(
    async (nextUser: MockUser) => {
      setMockSession(nextUser);
      setUser(nextUser);
      await loadVenueForUser(nextUser);
    },
    [loadVenueForUser],
  );

  const logout = useCallback(() => {
    setMockSession(null);
    setUser(null);
    setVenue(null);
  }, []);

  const refreshVenue = useCallback(async () => {
    await loadVenueForUser(user);
  }, [loadVenueForUser, user]);

  return (
    <PanelContext.Provider
      value={{
        lang,
        setLang,
        dict: getPanelDict(lang),
        user,
        venue,
        ready,
        loginAs,
        logout,
        refreshVenue,
      }}
    >
      {children}
    </PanelContext.Provider>
  );
}

export function usePanel(): PanelContextValue {
  const ctx = useContext(PanelContext);
  if (!ctx) throw new Error('usePanel debe usarse dentro de PanelProvider');
  return ctx;
}
