/**
 * CTA Component
 * Call-to-action section for Questionify
 */

import * as React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/button';
import { ArrowRight, Sparkles } from 'lucide-react';

interface CTAProps extends React.HTMLAttributes<HTMLElement> {
  /** Main title */
  title?: string;
  /** Description text */
  description?: string;
  /** Primary CTA */
  primaryCTA?: {
    text: string;
    href: string;
  };
  /** Secondary CTA */
  secondaryCTA?: {
    text: string;
    href: string;
  };
}

export function CTA({
  className,
  title = "Ready to create original assessments?",
  description = "Start generating research-backed, plagiarism-free questions tailored to your exact specifications.",
  primaryCTA = { text: "Get Started", href: "/register" },
  secondaryCTA = { text: "Learn More", href: "#features" },
  ...props
}: CTAProps) {
  return (
    <section
      className={cn(
        'relative overflow-hidden py-24 lg:py-32',
        className
      )}
      {...props}
    >
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary via-violet to-cyan opacity-90" />
      
      {/* Pattern overlay */}
      <div className="absolute inset-0 grid-pattern opacity-10" />
      
      {/* Glow effects */}
      <div className="absolute -left-40 top-0 h-80 w-80 rounded-full bg-white/10 blur-[100px]" />
      <div className="absolute -right-40 bottom-0 h-80 w-80 rounded-full bg-white/10 blur-[100px]" />

      <Container className="relative text-center">
        {/* Icon */}
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
          <Sparkles className="h-8 w-8 text-white" />
        </div>

        {/* Title */}
        <h2 className="mx-auto mb-4 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
          {title}
        </h2>

        {/* Description */}
        <p className="mx-auto mb-10 max-w-xl text-lg text-white/80">
          {description}
        </p>

        {/* CTAs */}
        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link href={primaryCTA.href}>
            <Button
              size="lg"
              variant="secondary"
              className="group h-12 px-8 text-base font-semibold"
            >
              {primaryCTA.text}
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </Link>
          <Link href={secondaryCTA.href}>
            <Button
              size="lg"
              variant="ghost"
              className="h-12 px-8 text-base text-white hover:bg-white/10 hover:text-white"
            >
              {secondaryCTA.text}
            </Button>
          </Link>
        </div>

        {/* Trust text */}
        <p className="mt-8 text-sm text-white/60">
          Research-backed • Plagiarism-free • AI-powered
        </p>
      </Container>
    </section>
  );
}
