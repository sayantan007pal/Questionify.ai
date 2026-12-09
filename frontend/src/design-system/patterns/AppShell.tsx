'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, Code2, FileText, History, LayoutDashboard, LogOut, Menu, Moon, Settings, Sun, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { IconButton } from '../components/Button';
import { Avatar, Logo } from '../components/Misc';

export type NavKey = 'dashboard' | 'text' | 'coding' | 'history' | 'settings';

export const NAV_ITEMS: { key: Exclude<NavKey, 'settings'>; label: string; short: string; href: string; icon: typeof FileText }[] = [
  { key: 'dashboard', label: 'Dashboard', short: 'Home', href: '/dashboard', icon: LayoutDashboard },
  { key: 'text', label: 'Text questions', short: 'Text', href: '/generate', icon: FileText },
  { key: 'coding', label: 'Coding questions', short: 'Coding', href: '/generate-coding', icon: Code2 },
  { key: 'history', label: 'History', short: 'History', href: '/generations', icon: History },
];

export interface ShellUser {
  name: string;
  email: string;
}

/* --------------------------------------------------------- Theme toggle */

/**
 * Light/dark switch. Pass `onToggle` to wire it to next-themes;
 * without it, it toggles the `dark` class on <html> (Storybook).
 */
export function ThemeToggle({ isDark, onToggle }: { isDark?: boolean; onToggle?: () => void }) {
  const [dark, setDark] = useState(!!isDark);
  useEffect(() => {
    if (isDark === undefined) setDark(document.documentElement.classList.contains('dark'));
    else setDark(isDark);
  }, [isDark]);
  const toggle = () => {
    if (onToggle) return onToggle();
    document.documentElement.classList.toggle('dark');
    setDark(document.documentElement.classList.contains('dark'));
  };
  return <IconButton label={dark ? 'Switch to light theme' : 'Switch to dark theme'} icon={dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />} onClick={toggle} />;
}

/* -------------------------------------------------------------- Sidebar */

function NavLink({ item, active, onClick }: { item: (typeof NAV_ITEMS)[number] | { key: NavKey; label: string; href: string; icon: typeof FileText }; active: boolean; onClick?: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        active ? 'bg-brand-soft font-medium text-brand-fg' : 'text-fg-muted hover:bg-surface-2 hover:text-fg',
      )}
    >
      <Icon className="h-[18px] w-[18px] flex-none" aria-hidden />
      {item.label}
    </Link>
  );
}

function SidebarContent({ active, user, onNavigate, onLogout, themeToggle }: { active: NavKey; user: ShellUser; onNavigate?: () => void; onLogout?: () => void; themeToggle: ReactNode }) {
  return (
    <>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.key} item={item} active={active === item.key} onClick={onNavigate} />
        ))}
      </nav>
      <div className="flex-1" />
      <NavLink item={{ key: 'settings', label: 'Settings', href: '/settings', icon: Settings }} active={active === 'settings'} onClick={onNavigate} />
      <div className="mt-2 flex items-center gap-2.5 border-t border-line-subtle px-1 pt-3">
        <Avatar name={user.name} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium text-fg">{user.name}</span>
          <span className="truncate text-xs text-fg-muted">{user.email}</span>
        </div>
        {themeToggle}
        {onLogout && <IconButton label="Log out" size="sm" icon={<LogOut className="h-4 w-4" />} onClick={onLogout} />}
      </div>
    </>
  );
}

/* ------------------------------------------------------------- AppShell */

export interface AppShellProps {
  active: NavKey;
  user: ShellUser;
  children: ReactNode;
  onLogout?: () => void;
  /** Wire to next-themes in the app; omit in Storybook. */
  isDark?: boolean;
  onToggleTheme?: () => void;
  /** Phones: show a back arrow and this title instead of the logo. */
  mobileTitle?: string;
  mobileBackHref?: string;
  /** Phones: extra buttons on the right of the top bar. */
  mobileActions?: ReactNode;
  /** Phones: hide the bottom tab bar (screens with their own sticky action bar). */
  hideBottomNav?: boolean;
}

/**
 * The frame of every signed-in screen.
 * Desktop (≥1024px): a sidebar. Phone/tablet: a top bar, a bottom tab bar, and a drawer for the rest.
 */
export function AppShell({ active, user, children, onLogout, isDark, onToggleTheme, mobileTitle, mobileBackHref, mobileActions, hideBottomNav }: AppShellProps) {
  const [open, setOpen] = useState(false);
  const toggle = <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />;

  return (
    <div className="q-root min-h-screen lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="hidden w-60 flex-none border-r border-line bg-surface lg:block">
        <div className="sticky top-0 flex h-screen flex-col gap-1 px-3.5 py-5">
          <Link href="/dashboard" className="mb-5 px-2.5">
            <Logo />
          </Link>
          <SidebarContent active={active} user={user} onLogout={onLogout} themeToggle={toggle} />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b border-line bg-surface/95 px-2 backdrop-blur lg:hidden">
        {mobileBackHref ? (
          <Link href={mobileBackHref} aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-lg text-fg hover:bg-surface-2">
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </Link>
        ) : (
          <Link href="/dashboard" className="px-2">
            <Logo />
          </Link>
        )}
        {mobileTitle && <span className="min-w-0 flex-1 truncate font-heading text-base font-semibold text-fg">{mobileTitle}</span>}
        {!mobileTitle && <span className="flex-1" />}
        {mobileActions}
        <IconButton label="Open menu" size="lg" icon={<Menu className="h-5 w-5" />} onClick={() => setOpen(true)} aria-expanded={open} />
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[min(320px,85vw)] flex-col gap-1 bg-surface px-3.5 py-4 shadow-overlay">
            <div className="mb-4 flex items-center justify-between pl-2.5">
              <Logo />
              <IconButton label="Close menu" size="lg" icon={<X className="h-5 w-5" />} onClick={() => setOpen(false)} />
            </div>
            <SidebarContent active={active} user={user} onLogout={onLogout} onNavigate={() => setOpen(false)} themeToggle={toggle} />
          </div>
        </div>
      )}

      <main id="main" className={cn('min-w-0 flex-1', !hideBottomNav && 'pb-20 lg:pb-0')}>
        {children}
      </main>

      {/* Mobile bottom tabs */}
      {!hideBottomNav && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-4 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const on = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={on ? 'page' : undefined}
                className={cn('flex flex-col items-center justify-center gap-1 text-[11px] font-medium', on ? 'text-brand-fg' : 'text-fg-muted')}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {item.short}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ PageBody */

/** Standard page padding and max width inside the shell. */
export function PageBody({ children, width = 'wide', className }: { children: ReactNode; width?: 'wide' | 'narrow'; className?: string }) {
  return (
    <div className={cn('mx-auto flex w-full flex-col gap-6 px-4 py-6 sm:px-6 lg:gap-7 lg:px-10 lg:py-8', width === 'wide' ? 'max-w-[1200px]' : 'max-w-[880px]', className)}>
      {children}
    </div>
  );
}

/* ----------------------------------------------------------- PageHeader */

export function PageHeader({ eyebrow, title, description, actions, meta }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode; meta?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        {eyebrow && <span className="font-code text-[11px] uppercase tracking-[0.06em] text-fg-muted">{eyebrow}</span>}
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-fg sm:text-[28px] sm:leading-9">{title}</h1>
        {description && <p className="text-sm text-fg-muted sm:text-[15px]">{description}</p>}
        {meta}
      </div>
      {actions && <div className="flex w-full flex-wrap gap-2 sm:w-auto">{actions}</div>}
    </header>
  );
}
