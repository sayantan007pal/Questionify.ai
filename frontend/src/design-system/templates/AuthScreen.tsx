'use client';

import Link from 'next/link';
import { Button } from '../components/Button';
import { TextField } from '../components/Field';
import { Logo } from '../components/Misc';

export interface AuthScreenProps {
  mode: 'login' | 'register';
  error?: string;
  loading?: boolean;
}

/** Sign in and sign up. The pitch panel shows from 1024px; phones get the form alone. */
export function AuthScreen({ mode, error, loading }: AuthScreenProps) {
  const login = mode === 'login';
  return (
    <div className="q-root grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Link href="/" className="self-start">
          <Logo />
        </Link>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 py-10">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-heading text-[28px] font-semibold tracking-tight text-fg">{login ? 'Welcome back' : 'Create your account'}</h1>
            <p className="text-sm text-fg-muted">{login ? 'Sign in to see your question sets.' : 'Start generating original questions in minutes.'}</p>
          </div>
          {error && (
            <p role="alert" className="rounded-lg border border-danger/40 bg-danger-soft px-3 py-2.5 text-sm text-danger-fg">
              {error}
            </p>
          )}
          <form className="flex flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
            {!login && <TextField label="Name" autoComplete="name" />}
            <TextField label="Email" type="email" autoComplete="email" />
            <TextField label="Password" type="password" autoComplete={login ? 'current-password' : 'new-password'} hint={login ? undefined : 'At least 8 characters.'} />
            <Button type="submit" size="lg" fullWidth loading={loading}>
              {login ? 'Sign in' : 'Create account'}
            </Button>
          </form>
          <p className="text-center text-sm text-fg-muted">
            {login ? 'New to Questionify? ' : 'Already have an account? '}
            <Link href={login ? '/register' : '/login'} className="font-medium text-brand-fg hover:underline">
              {login ? 'Create an account' : 'Sign in'}
            </Link>
          </p>
        </main>
      </div>
      <aside className="hidden flex-col justify-between bg-[#0D0F12] p-12 text-[#E8EAED] lg:flex">
        <span className="font-code text-xs text-[#B8F35A]">{'// research → generate → judge'}</span>
        <div className="flex max-w-md flex-col gap-4">
          <p className="font-heading text-3xl font-semibold leading-tight tracking-tight">Original questions, checked by an AI judge before you see them.</p>
          <p className="text-[15px] leading-relaxed text-[#9AA0A9]">A research agent studies your topic, a generator writes, and a judge sends weak questions back for a rewrite.</p>
        </div>
        <ol className="grid grid-cols-3 gap-2 font-code text-[11px]">
          {['research', 'generate', 'judge'].map((s) => (
            <li key={s} className="flex flex-col gap-2">
              <span className="h-1 rounded-full bg-[#B8F35A]" />
              <span className="text-[#B8F35A]">{s} ✓</span>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
