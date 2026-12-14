'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { usePanel } from '@/components/panel/PanelProvider';
import { LanguageSelect } from '@/components/panel/LanguageSelect';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { slugify } from '@/domain/formatters';
import { createVenue } from '@/services/venue.service';
import { createId } from '@/services/mock-db';

export default function OnboardingPage() {
  const router = useRouter();
  const { lang, setLang, dict, user, loginAs, logout } = usePanel();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugEdited) {
      setSlug(slugify(value));
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugEdited(true);
    setSlug(value);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanSlug = slug.trim();
    if (!name.trim()) {
      setError('Escribe el nombre de tu local.');
      return;
    }
    if (!/^[a-z0-9-]{3,40}$/.test(cleanSlug)) {
      setError('El enlace debe tener de 3 a 40 letras minúsculas, números o guiones.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const venue = await createVenue({ name: name.trim(), slug: cleanSlug });
      await loginAs({
        id: user?.id ?? createId(),
        email: user?.email ?? 'nuevo@serf.app',
        venue_id: venue.id,
      });
      router.push('/panel/orders');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el local.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[380px] flex-col justify-center px-4 py-10">
      <div className="mb-4 flex justify-end">
        <LanguageSelect value={lang} onChange={setLang} />
      </div>

      <div className="mb-6 text-center">
        <div className="mx-auto mb-2 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--serf-fg)] text-lg font-bold text-white">
          S
        </div>
        <h1 className="text-2xl font-bold">{dict.auth.createVenue}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="onb-name" className="mb-1 block text-sm font-medium">
            {dict.auth.venueName}
          </label>
          <Input
            id="onb-name"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Ej. Café Central"
          />
        </div>

        <div>
          <label htmlFor="onb-slug" className="mb-1 block text-sm font-medium">
            {dict.auth.venueSlug}
          </label>
          <Input
            id="onb-slug"
            type="text"
            maxLength={40}
            value={slug}
            onChange={(e) => handleSlugChange(e.target.value)}
            placeholder="cafe-central"
          />
          <p className="mt-1 text-xs text-[var(--serf-mut)]">
            Tu menú: <code>/menu/{slug || '...'}</code>
          </p>
        </div>

        {error ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-[var(--serf-bad)]">{error}</p>
        ) : null}

        <Button type="submit" variant="primary" fullWidth disabled={loading}>
          {dict.auth.createMyVenue}
        </Button>

        <Button variant="secondary" fullWidth onClick={handleLogout}>
          {dict.auth.logout}
        </Button>
      </form>
    </main>
  );
}
