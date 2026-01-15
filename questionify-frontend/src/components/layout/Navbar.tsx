'use client';

/**
 * Navbar Component
 * Reusable navigation header with responsive design
 */

import * as React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Container } from './Container';
import {
  Menu,
  X,
  Sparkles,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  badge?: string;
}

interface NavbarProps extends React.HTMLAttributes<HTMLElement> {
  /** Navigation items */
  items?: NavItem[];
  /** Variant style */
  variant?: 'default' | 'transparent' | 'blur';
  /** Show auth buttons */
  showAuth?: boolean;
}

const defaultNavItems: NavItem[] = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Why Questionify', href: '#value-proposition' },
  { label: 'Use Cases', href: '#use-cases' },
];

const navbarVariants = {
  default: 'bg-background border-b border-border',
  transparent: 'bg-transparent',
  blur: 'bg-background/80 backdrop-blur-lg border-b border-border/50',
};

export function Navbar({
  className,
  items = defaultNavItems,
  variant = 'blur',
  showAuth = true,
  ...props
}: NavbarProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        isScrolled ? navbarVariants.blur : navbarVariants[variant],
        className
      )}
      {...props}
    >
      <Container>
        <nav className="flex h-16 items-center justify-between lg:h-18">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-violet to-cyan shadow-lg group-hover:shadow-primary/25 transition-shadow">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">
              Questionify
              <span className="text-primary">.ai</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-1 lg:flex">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="relative px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.label}
                {item.badge && (
                  <span className="absolute -top-1 -right-1 flex h-4 items-center rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}
          </div>

          {/* Auth Buttons */}
          {showAuth && (
            <div className="hidden items-center gap-3 lg:flex">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm" className="btn-shine">
                  Get Started
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
            aria-label="Toggle menu"
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="absolute left-0 right-0 top-full border-b border-border bg-background/95 backdrop-blur-lg lg:hidden">
            <div className="container py-4">
              <nav className="flex flex-col gap-2">
                {items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className="rounded-lg px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                ))}
                {showAuth && (
                  <div className="mt-2 flex flex-col gap-2 border-t border-border pt-4">
                    <Link href="/login" onClick={() => setIsOpen(false)}>
                      <Button variant="ghost" className="w-full justify-center">
                        Sign In
                      </Button>
                    </Link>
                    <Link href="/register" onClick={() => setIsOpen(false)}>
                      <Button className="w-full justify-center">
                        Get Started
                      </Button>
                    </Link>
                  </div>
                )}
              </nav>
            </div>
          </div>
        )}
      </Container>
    </header>
  );
}
