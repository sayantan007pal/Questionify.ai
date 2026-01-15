'use client';

/**
 * Footer Component
 * Premium footer with animations and hover effects
 */

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Container } from './Container';
import { Separator } from '@/components/ui/separator';
import {
  Sparkles,
  Twitter,
  Github,
  Linkedin,
  Mail,
} from 'lucide-react';

interface FooterLink {
  label: string;
  href: string;
}

interface FooterSection {
  title: string;
  links: FooterLink[];
}

interface FooterProps extends React.HTMLAttributes<HTMLElement> {
  sections?: FooterSection[];
  showSocial?: boolean;
}

const defaultSections: FooterSection[] = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'How It Works', href: '#how-it-works' },
      { label: 'Use Cases', href: '#use-cases' },
      { label: 'Why Questionify', href: '#value-proposition' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Documentation', href: '/docs' },
      { label: 'API Reference', href: '/api' },
      { label: 'Blog', href: '/blog' },
      { label: 'Support', href: '/support' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Careers', href: '/careers' },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
  },
];

const socialLinks = [
  { icon: Twitter, href: 'https://twitter.com', label: 'Twitter' },
  { icon: Github, href: 'https://github.com', label: 'GitHub' },
  { icon: Linkedin, href: 'https://linkedin.com', label: 'LinkedIn' },
  { icon: Mail, href: 'mailto:hello@questionify.ai', label: 'Email' },
];

export function Footer({
  className,
  sections = defaultSections,
  showSocial = true,
  ...props
}: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className={cn(
        'relative border-t',
        'border-slate-200 dark:border-slate-800',
        'bg-slate-50 dark:bg-slate-950',
        className
      )}
      {...props}
    >
      <Container size="wide" className="py-12 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-5">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2 group">
              <motion.div 
                className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-violet-600 to-cyan-600 shadow-lg shadow-blue-500/25 group-hover:shadow-blue-500/40 transition-shadow"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Sparkles className="h-5 w-5 text-white" />
              </motion.div>
              <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Questionify
                <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">.ai</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Generate unique, research-backed assessment questions that test deep understanding 
              without plagiarism concerns — tailored to your exact needs through AI-guided conversation.
            </p>
            
            {/* Social Links */}
            {showSocial && (
              <div className="mt-6 flex items-center gap-2">
                {socialLinks.map((social) => (
                  <motion.a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-lg transition-colors',
                      'text-slate-500 dark:text-slate-400',
                      'hover:bg-slate-200 dark:hover:bg-slate-800',
                      'hover:text-slate-900 dark:hover:text-white'
                    )}
                    aria-label={social.label}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <social.icon className="h-5 w-5" />
                  </motion.a>
                ))}
              </div>
            )}
          </div>

          {/* Link Sections */}
          {sections.map((section) => (
            <div key={section.title}>
              <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
                {section.title}
              </h3>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={cn(
                        'text-sm transition-colors',
                        'text-slate-600 dark:text-slate-400',
                        'hover:text-slate-900 dark:hover:text-white'
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <Separator className="my-8 bg-slate-200 dark:bg-slate-800" />

        {/* Bottom Bar */}
        <div className="flex flex-col items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-500 sm:flex-row">
          <p>© {currentYear} Questionify. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link 
              href="/privacy" 
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Privacy Policy
            </Link>
            <Link 
              href="/terms" 
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Terms of Service
            </Link>
            <Link 
              href="/cookies" 
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Cookie Policy
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
