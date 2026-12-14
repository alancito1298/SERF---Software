'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePanel } from '@/components/panel/PanelProvider';
import { LanguageSelect } from '@/components/panel/LanguageSelect';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { createId } from '@/services/mock-db';

export default function SignupPage() {
  const router = useRouter();
  const { lang, setLang, dict, loginAs } = usePanel();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Escribe un email válido.');
      return;
    }
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (!accepted) {
      setError('Debes aceptar las condiciones para crear la cuenta.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await loginAs({
        id: createId(),
        email: email.trim(),
        venue_id: null,
      });
      router.push('/onboarding');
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
        <h1 className="text-2xl font-bold">{dict.auth.signup}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-[var(--serf-bad)]">{error}</p>
        ) : null}

        <div>
          <label htmlFor="signup-email" className="mb-1 block text-sm font-medium">
            {dict.auth.email}
          </label>
          <Input
            id="signup-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="signup-pw" className="mb-1 block text-sm font-medium">
            {dict.auth.passwordHint}
          </label>
          <Input
            id="signup-pw"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <label className="flex items-start gap-2.5 py-1 text-xs leading-relaxed text-[var(--serf-fg)]">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--serf-primary)]"
          />
          <span>
            He leído y acepto las{' '}
            <Link href={`/legal?lang=${lang}#${lang}-terms`} className="underline">
              condiciones de uso
            </Link>
            , la{' '}
            <Link href={`/legal?lang=${lang}#${lang}-privacy`} className="underline">
              política de privacidad
            </Link>{' '}
            y el{' '}
            <Link href={`/legal?lang=${lang}#${lang}-dpa`} className="underline">
              contrato de encargado del tratamiento
            </Link>
            .
          </span>
        </label>

        <Button type="submit" variant="primary" fullWidth disabled={loading}>
          {dict.auth.signup}
        </Button>

        <Link href="/login" className="block">
          <Button variant="secondary" fullWidth>
            {dict.auth.alreadyHaveAccount}
          </Button>
        </Link>
      </form>
    </main>
  );
}
