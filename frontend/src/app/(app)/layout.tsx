'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { checkAuth } from '@/store/slices/authSlice';

/**
 * Every signed-in page. Verifies the stored session once on entry and sends visitors
 * without one to /login. Pages below render only once the user is known.
 */
export default function SignedInLayout({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  // Arriving straight from /login or /register: already verified.
  const [checking, setChecking] = useState(!isAuthenticated);

  useEffect(() => {
    if (!checking) return;
    dispatch(checkAuth()).finally(() => setChecking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- check once on entry
  }, []);

  useEffect(() => {
    if (!checking && !isAuthenticated) router.replace('/login');
  }, [checking, isAuthenticated, router]);

  if (!isAuthenticated) {
    return (
      <div className="q-root flex min-h-screen items-center justify-center" aria-busy="true">
        <Loader2 className="h-6 w-6 animate-spin text-fg-muted" aria-hidden />
        <span className="sr-only">Loading</span>
      </div>
    );
  }
  return <>{children}</>;
}
