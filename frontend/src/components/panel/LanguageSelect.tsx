'use client';

import type { PanelLanguage } from '@/domain/types';

interface LanguageSelectProps {
  value: PanelLanguage;
  onChange: (lang: PanelLanguage) => void;
}

export function LanguageSelect({ value, onChange }: LanguageSelectProps) {
  return (
    <select
      aria-label="Language / Idioma / Lingua"
      value={value}
      onChange={(e) => onChange(e.target.value as PanelLanguage)}
      className="rounded-lg border border-[var(--serf-line)] bg-[var(--serf-card)] px-2.5 py-1.5 text-sm text-[var(--serf-fg)]"
    >
      <option value="es">Español</option>
      <option value="en">English</option>
      <option value="it">Italiano</option>
    </select>
  );
}
