'use client';

import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import toast from 'react-hot-toast';
import { AppShell, type AppShellProps } from '@/design-system/patterns/AppShell';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logout } from '@/store/slices/authSlice';

/** Signs out and returns to /login. */
export function useLogout() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  return async () => {
    await dispatch(logout());
    toast.success('Signed out');
    router.replace('/login');
  };
}

export type AppFrameProps = Omit<AppShellProps, 'user' | 'onLogout' | 'isDark' | 'onToggleTheme'>;

/**
 * The design system's AppShell wired to the signed-in user, next-themes and logout.
 * Every page under `app/(app)` renders inside it.
 */
export function AppFrame(props: AppFrameProps) {
  const user = useAppSelector((s) => s.auth.user);
  const { resolvedTheme, setTheme } = useTheme();
  const onLogout = useLogout();
  const isDark = resolvedTheme === 'dark';

  return (
    <AppShell
      {...props}
      user={{ name: user?.name ?? '', email: user?.email ?? '' }}
      isDark={isDark}
      onToggleTheme={() => setTheme(isDark ? 'light' : 'dark')}
      onLogout={onLogout}
    />
  );
}
