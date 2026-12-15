'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Sends a visitor with a saved session to the dashboard; the (app) layout checks the token itself. */
export function SignedInRedirect() {
  const router = useRouter();
  useEffect(() => {
    if (localStorage.getItem('token')) router.replace('/dashboard');
  }, [router]);
  return null;
}
