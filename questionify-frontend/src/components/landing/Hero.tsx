'use client';

/**
 * Hero Component
 * Main hero section for Questionify.ai - AI-powered question generation platform
 */

import * as React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/layout/Container';
import {
  ArrowRight,
  BookOpen,
  Sparkles,
  Search,
  Shield,
  MessageSquare,
  Brain,
  FileQuestion,
} from 'lucide-react';

interface HeroProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** Badge text */
  badge?: string;
  /** Main heading */
  heroTitle?: React.ReactNode;
  /** Subtitle/description */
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

// Floating icon component for decoration
function FloatingIcon({ 
  icon: Icon, 
  className, 
  delay = '0' 
}: { 
  icon: React.ElementType; 
  className?: string; 
  delay?: string;
}) {
  return (
    <div 
      className={cn(
        'absolute flex h-12 w-12 items-center justify-center rounded-xl bg-background/80 shadow-lg backdrop-blur-sm border border-border/50 animate-float',
        className
      )}
      style={{ animationDelay: delay }}
    >
      <Icon className="h-6 w-6 text-primary" />
    </div>
  );
}

export function Hero({
  className,
  badge = "✨ Agentic AI Question Generation",
  heroTitle,
  description = "Generate unique, research-backed assessment questions that test deep understanding without plagiarism concerns — tailored to your exact needs through AI-guided conversation.",
  primaryCTA = { text: "Get Started", href: "/register" },
  secondaryCTA = { text: "Learn More", href: "#how-it-works" },
  ...props
}: HeroProps) {
  return (
    <section
      className={cn(
        'relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950',
        className
      )}
      {...props}
    >
      {/* Background Effects */}
      <div className="absolute inset-0 hero-pattern" />
      <div className="absolute inset-0 grid-pattern opacity-30" />
      
      {/* Gradient Orbs */}
      <div className="absolute -left-40 -top-40 h-80 w-80 rounded-full bg-primary/20 blur-[100px]" />
      <div className="absolute -right-40 top-1/3 h-80 w-80 rounded-full bg-violet/20 blur-[100px]" />
      <div className="absolute -bottom-40 left-1/3 h-80 w-80 rounded-full bg-cyan/20 blur-[100px]" />

      <Container className="relative pt-32 pb-20 lg:pt-40 lg:pb-32">
        <div className="mx-auto max-w-4xl text-center">
          {/* Badge */}
          <div className="mb-8 inline-flex animate-fade-in-down">
            <Badge variant="outline" className="border-primary/30 bg-primary/10 px-4 py-1.5 text-sm text-primary">
              {badge}
            </Badge>
          </div>

          {/* Title */}
          <h1 className="mb-6 animate-fade-in-up text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
            {heroTitle || (
              <>
                Research-Backed
                <span className="block bg-gradient-to-r from-blue-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
                  Question Generation
                </span>
              </>
            )}
          </h1>

          {/* Description */}
          <p className="mx-auto mb-10 max-w-2xl animate-fade-in-up animation-delay-200 text-lg text-slate-400 sm:text-xl">
            {description}
          </p>

          {/* CTAs */}
          <div className="flex flex-col items-center justify-center gap-4 animate-fade-in-up animation-delay-300 sm:flex-row">
            <Link href={primaryCTA.href}>
              <Button size="lg" className="group h-12 px-8 text-base btn-shine">
                {primaryCTA.text}
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href={secondaryCTA.href}>
              <Button
                size="lg"
                variant="outline"
                className="h-12 border-white/20 px-8 text-base text-white hover:bg-white/10 hover:text-white"
              >
                <BookOpen className="mr-2 h-4 w-4" />
                {secondaryCTA.text}
              </Button>
            </Link>
          </div>

          {/* Value Highlights */}
          <div className="mt-16 animate-fade-in-up animation-delay-500">
            <div className="flex flex-wrap items-center justify-center gap-6 lg:gap-10">
              <div className="flex items-center gap-2 text-slate-400">
                <Shield className="h-5 w-5 text-primary" />
                <span className="text-sm font-medium">Plagiarism-Free</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <Search className="h-5 w-5 text-violet" />
                <span className="text-sm font-medium">Research-Driven</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <MessageSquare className="h-5 w-5 text-cyan" />
                <span className="text-sm font-medium">Conversational AI</span>
              </div>
            </div>
          </div>
        </div>

        {/* Floating Icons - Decorative */}
        <FloatingIcon icon={Brain} className="left-[10%] top-[30%] hidden lg:flex" delay="0s" />
        <FloatingIcon icon={FileQuestion} className="right-[10%] top-[25%] hidden lg:flex" delay="0.5s" />
        <FloatingIcon icon={Sparkles} className="left-[15%] bottom-[25%] hidden lg:flex" delay="1s" />
        <FloatingIcon icon={Search} className="right-[15%] bottom-[30%] hidden lg:flex" delay="1.5s" />
      </Container>

      {/* Bottom Gradient Fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
}
