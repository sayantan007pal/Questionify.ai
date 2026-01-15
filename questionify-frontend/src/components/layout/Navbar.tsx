'use client';

/**
 * Navbar Component
 * Premium navigation with glass morphism, theme toggle, and smooth animations
 */

import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Container } from './Container';
import {
  Menu,
  X,
  Sparkles,
  ArrowRight,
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

const mobileMenuVariants = {
  closed: {
    opacity: 0,
    y: -20,
    transition: { duration: 0.2, ease: 'easeIn' as const },
  },
  open: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: 'easeOut' as const },
  },
};

const menuItemVariants = {
  closed: { opacity: 0, x: -10 },
  open: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.05, duration: 0.3 },
  }),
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

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on resize
  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Prevent scroll when mobile menu is open
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const navbarClasses = cn(
    'fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b',
    isScrolled
      ? 'bg-white/80 dark:bg-black/80 backdrop-blur-lg border-gray-200 dark:border-white/10 shadow-sm'
      : variant === 'transparent'
      ? 'bg-transparent border-transparent'
      : 'bg-white/80 dark:bg-black/80 backdrop-blur-lg border-gray-200 dark:border-white/10',
    className
  );

  return (
    <header className={navbarClasses} {...props}>
      <Container size="wide">
        <nav className="flex h-16 items-center justify-between lg:h-18">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group z-10">
            <motion.div 
              className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-violet-600 to-cyan-600 shadow-lg shadow-blue-500/25 group-hover:shadow-blue-500/40 transition-shadow"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Sparkles className="h-5 w-5 text-white" />
            </motion.div>
            <span className="text-xl font-bold tracking-tight text-foreground">
              Questionify
              <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">.ai</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-1 lg:flex">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="relative px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 transition-colors hover:text-primary-600 dark:hover:text-primary-400 group"
              >
                {item.label}
                <span className="absolute bottom-0 left-4 right-4 h-0.5 bg-gradient-to-r from-blue-600 to-violet-600 scale-x-0 transition-transform origin-left group-hover:scale-x-100" />
                {item.badge && (
                  <span className="absolute -top-1 -right-1 flex h-4 items-center rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-1.5 text-[10px] font-semibold text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}
          </div>

          {/* Right side: Theme toggle + Auth */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle - Always visible */}
            <ThemeToggle size="sm" />

            {/* Auth Buttons - Desktop */}
            {showAuth && (
              <div className="hidden items-center gap-3 lg:flex">
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                    Sign In
                  </Button>
                </Link>
                <Link href="/register">
                  <Button 
                    size="sm" 
                    className="bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white shadow-md shadow-blue-500/25 hover:shadow-blue-500/40 transition-all group"
                  >
                    Get Started
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <motion.button
              onClick={() => setIsOpen(!isOpen)}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
              aria-label="Toggle menu"
              whileTap={{ scale: 0.9 }}
            >
              <AnimatePresence mode="wait">
                {isOpen ? (
                  <motion.div
                    key="close"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <X className="h-5 w-5" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="menu"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Menu className="h-5 w-5" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </nav>
      </Container>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            variants={mobileMenuVariants}
            initial="closed"
            animate="open"
            exit="closed"
            className="absolute left-0 right-0 top-full border-b border-border bg-background/95 dark:bg-slate-900/95 backdrop-blur-xl lg:hidden"
          >
            <Container className="py-4">
              <nav className="flex flex-col gap-2">
                {items.map((item, i) => (
                  <motion.div
                    key={item.href}
                    variants={menuItemVariants}
                    custom={i}
                    initial="closed"
                    animate="open"
                  >
                    <Link
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                      className="rounded-lg px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground block"
                    >
                      {item.label}
                    </Link>
                  </motion.div>
                ))}
                {showAuth && (
                  <motion.div
                    variants={menuItemVariants}
                    custom={items.length}
                    initial="closed"
                    animate="open"
                    className="mt-2 flex flex-col gap-2 border-t border-border pt-4"
                  >
                    <Link href="/login" onClick={() => setIsOpen(false)}>
                      <Button variant="ghost" className="w-full justify-center">
                        Sign In
                      </Button>
                    </Link>
                    <Link href="/register" onClick={() => setIsOpen(false)}>
                      <Button className="w-full justify-center bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white">
                        Get Started
                        <ArrowRight className="ml-1.5 h-4 w-4" />
                      </Button>
                    </Link>
                  </motion.div>
                )}
              </nav>
            </Container>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
