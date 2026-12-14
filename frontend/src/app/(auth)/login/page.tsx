'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePanel } from '@/components/panel/PanelProvider';
import { LanguageSelect } from '@/components/panel/LanguageSelect';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DEFAULT_DEMO_USER } from '@/stores/auth.store';

export default function LoginPage() {
  const router = useRouter();
  const { lang, setLang, dict, loginAs } = usePanel();
  const [email, setEmail] = useState(DEFAULT_DEMO_USER.email);
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Email o contraseña incorrectos.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await loginAs({
        id: DEFAULT_DEMO_USER.id,
        email: email.trim(),
        venue_id: DEFAULT_DEMO_USER.venue_id,
      });
      router.push('/panel/orders');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[360px] flex-col justify-center px-4 py-10">
      <div className="mb-4 flex justify-end">
        <LanguageSelect value={lang} onChange={setLang} />
      </div>

      <div className="mb-6 text-center">
        <div className="mx-auto mb-2 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--serf-fg)] text-lg font-bold text-white">
          S
        </div>
        <h1 className="text-2xl font-bold">{dict.auth.panelTitle}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-[var(--serf-bad)]">{error}</p>
        ) : null}

        <div>
          <label htmlFor="login-email" className="mb-1 block text-sm font-medium">
            {dict.auth.email}
          </label>
          <Input
            id="login-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="login-pw" className="mb-1 block text-sm font-medium">
            {dict.auth.password}
          </label>
          <Input
            id="login-pw"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <Button type="submit" variant="primary" fullWidth disabled={loading}>
          {dict.auth.login}
        </Button>

        <Link href="/signup" className="block">
          <Button variant="secondary" fullWidth>
            {dict.auth.createNewAccount}
          </Button>
        </Link>
      </form>

      <p className="mt-6 text-center text-xs text-[var(--serf-mut)]">
        Modo demo frontend · Pulsa <strong>{dict.auth.login}</strong> para entrar en{' '}
        <strong>Bar Demo</strong>.
      </p>
    </main>
  );
}
