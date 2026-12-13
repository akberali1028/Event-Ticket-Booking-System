import { useState, type FormEvent } from 'react';
import { api, CATEGORIES, saveSession } from '../api';
import { CATEGORY, ErrorText, Field, input, primaryButton } from '../ui';

export function Auth({ onSignedIn }: { onSignedIn: () => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError('');
    try {
      if (signup) await api('/auth/register', 'POST', form);
      const { accessToken } = await api<{ accessToken: string }>('/auth/login', 'POST', { email: form.email, password: form.password });
      saveSession(accessToken, form.email);
      onSignedIn();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh md:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col justify-between gap-8 bg-ink px-6 pb-8 pt-[max(2rem,env(safe-area-inset-top))] text-white md:p-14">
        <span className="font-display text-3xl font-extrabold">Box office</span>
        <div>
          <h1 className="max-w-[12ch] font-display text-5xl font-extrabold leading-[0.95] md:text-8xl">
            Concerts, talks, matches and plays.
          </h1>
          <p className="mt-4 max-w-[40ch] text-white/75 md:text-lg">Find an event, pick your seats and keep every booking in one place.</p>
        </div>
        <ul className="hidden gap-3 md:flex">
          {CATEGORIES.map((c) => (
            <li key={c} className={`${CATEGORY[c].bg} rounded-xl px-4 py-3 font-display text-xl font-semibold`}>
              {CATEGORY[c].label}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex items-start justify-center px-6 py-8 md:items-center md:p-14">
        <form onSubmit={submit} className="grid w-full max-w-sm gap-5">
          <div>
            <h2 className="font-display text-4xl font-extrabold">{signup ? 'Create your account' : 'Sign in'}</h2>
            <p className="mt-1 text-muted">{signup ? 'It takes a few seconds.' : 'Welcome back.'}</p>
          </div>
          {signup && (
            <Field label="Name">
              <input name="name" required autoComplete="name" className={input} />
            </Field>
          )}
          <Field label="Email">
            <input name="email" type="email" required autoComplete="email" className={input} />
          </Field>
          <Field label={signup ? 'Password (at least 8 characters)' : 'Password'}>
            <input
              name="password"
              type="password"
              required
              minLength={signup ? 8 : undefined}
              autoComplete={signup ? 'new-password' : 'current-password'}
              className={input}
            />
          </Field>
          <ErrorText>{error}</ErrorText>
          <button disabled={busy} className={primaryButton}>
            {busy ? 'One moment…' : signup ? 'Create account' : 'Sign in'}
          </button>
          <p className="text-center text-sm text-muted">
            {signup ? 'Already have an account?' : 'New here?'}{' '}
            <button
              type="button"
              onClick={() => { setMode(signup ? 'login' : 'signup'); setError(''); }}
              className="font-semibold text-ink underline underline-offset-4"
            >
              {signup ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        </form>
      </section>
    </main>
  );
}
