'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Button } from '@/design-system/components/Button';
import { Switch } from '@/design-system/components/Choice';
import { TextField } from '@/design-system/components/Field';
import { Logo } from '@/design-system/components/Misc';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { checkAuth, clearError, login, register } from '@/store/slices/authSlice';
import { validateAuth, type AuthFields, type AuthMode } from './authValidation';

/** Sign in and sign up, built from the AuthScreen template. */
export function AuthPage({ mode }: { mode: AuthMode }) {
  const isLogin = mode === 'login';
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isLoading, error, isAuthenticated } = useAppSelector((s) => s.auth);
  const [fields, setFields] = useState<AuthFields>({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(clearError()); // an error left by the other auth page is stale here
    dispatch(checkAuth()); // a stored, still-valid session skips the form
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated) router.replace('/dashboard');
  }, [isAuthenticated, router]);

  const bind = (key: keyof AuthFields) => ({
    value: fields[key],
    onChange: (e: ChangeEvent<HTMLInputElement>) => setFields((f) => ({ ...f, [key]: e.target.value })),
  });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const problem = validateAuth(mode, fields);
    setFormError(problem);
    if (problem) return;
    const { name, email, password } = fields;
    const result = await (isLogin ? dispatch(login({ email, password })) : dispatch(register({ name, email, password })));
    if (result.meta.requestStatus === 'fulfilled') toast.success(isLogin ? 'Welcome back!' : 'Account created successfully!');
  };

  const shownError = formError ?? error;
  const mismatch = !isLogin && !!fields.confirmPassword && fields.password !== fields.confirmPassword;
  const passwordType = showPassword ? 'text' : 'password';

  return (
    <div className="q-root grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Logo className="self-start" />
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 py-10">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-heading text-[28px] font-semibold tracking-tight text-fg">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
            <p className="text-sm text-fg-muted">{isLogin ? 'Sign in to see your question sets.' : 'Start generating original questions in minutes.'}</p>
          </div>
          {shownError && (
            <p role="alert" className="rounded-lg border border-danger/40 bg-danger-soft px-3 py-2.5 text-sm text-danger-fg">
              {shownError}
            </p>
          )}
          <form className="flex flex-col gap-4" onSubmit={onSubmit}>
            {!isLogin && <TextField label="Name" autoComplete="name" maxLength={100} {...bind('name')} />}
            <TextField label="Email" type="email" autoComplete="email" {...bind('email')} />
            <TextField
              label="Password"
              type={passwordType}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              hint={isLogin ? undefined : 'At least 8 characters.'}
              {...bind('password')}
            />
            {!isLogin && (
              <TextField
                label="Confirm password"
                type={passwordType}
                autoComplete="new-password"
                error={mismatch ? 'Passwords do not match' : undefined}
                {...bind('confirmPassword')}
              />
            )}
            {/* The Switch row is 24px; stretch its label to a 44px touch target. */}
            <div className="[&>label]:min-h-11 [&>label]:items-center">
              <Switch label={isLogin ? 'Show password' : 'Show passwords'} checked={showPassword} onChange={setShowPassword} />
            </div>
            <Button type="submit" size="lg" fullWidth loading={isLoading}>
              {isLogin ? 'Sign in' : 'Create account'}
            </Button>
          </form>
          <p className="text-center text-sm text-fg-muted">
            {isLogin ? 'New to Questionify? ' : 'Already have an account? '}
            <Link href={isLogin ? '/register' : '/login'} className="font-medium text-brand-fg hover:underline">
              {isLogin ? 'Create an account' : 'Sign in'}
            </Link>
          </p>
        </main>
      </div>
      {/* Always dark: the dark theme's tokens give the panel its near-black and lime. */}
      <aside className="dark hidden flex-col justify-between bg-canvas p-12 text-fg lg:flex">
        <span className="font-code text-xs text-success">{'// research → generate → judge'}</span>
        <div className="flex max-w-md flex-col gap-4">
          <p className="font-heading text-3xl font-semibold leading-tight tracking-tight">Original questions, checked by an AI judge before you see them.</p>
          <p className="text-[15px] leading-relaxed text-fg-muted">A research agent studies your topic, a generator writes, and a judge sends weak questions back for a rewrite.</p>
        </div>
        <ol className="grid grid-cols-3 gap-2 font-code text-[11px]">
          {['research', 'generate', 'judge'].map((s) => (
            <li key={s} className="flex flex-col gap-2">
              <span className="h-1 rounded-full bg-success" />
              <span className="text-success">{s} ✓</span>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
