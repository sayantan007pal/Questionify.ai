'use client';

/**
 * Hero Component
 * Premium hero section with cinematic animations and glass morphism
 */

import * as React from 'react';
import Link from 'next/link';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/layout/Container';
import { GradientText, FloatingElement } from '@/components/ui/motion';
import {
  ArrowRight,
  BookOpen,
  Sparkles,
  Search,
  Shield,
  MessageSquare,
  Brain,
  FileQuestion,
  ChevronDown,
} from 'lucide-react';

interface HeroProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  badge?: string;
  heroTitle?: React.ReactNode;
  description?: string;
  primaryCTA?: { text: string; href: string };
  secondaryCTA?: { text: string; href: string };
}

// Animated gradient orb
function GradientOrb({ 
  className, 
  delay = 0 
}: { 
  className?: string; 
  delay?: number;
}) {
  return (
    <motion.div
      className={cn('absolute rounded-full blur-[100px]', className)}
      animate={{
        scale: [1, 1.2, 1],
        opacity: [0.3, 0.5, 0.3],
      }}
      transition={{
        duration: 8,
        repeat: Infinity,
        ease: 'easeInOut',
        delay,
      }}
    />
  );
}

// Floating icon decoration
function FloatingIcon({ 
  icon: Icon, 
  className, 
  delay = 0,
  color = 'primary',
}: { 
  icon: React.ElementType; 
  className?: string; 
  delay?: number;
  color?: 'primary' | 'violet' | 'cyan';
}) {
  const colorClasses = {
    primary: 'text-blue-600 dark:text-blue-400 shadow-blue-500/20',
    violet: 'text-violet-600 dark:text-violet-400 shadow-violet-500/20',
    cyan: 'text-cyan-600 dark:text-cyan-400 shadow-cyan-500/20',
  };

  return (
    <FloatingElement delay={delay} duration={4} className={className}>
      <motion.div 
        className={cn(
          'flex h-14 w-14 items-center justify-center rounded-2xl',
          'bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl',
          'border border-slate-200/50 dark:border-slate-700/50',
          'shadow-lg',
          colorClasses[color]
        )}
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: delay + 0.5, duration: 0.5, ease: 'easeOut' }}
      >
        <Icon className="h-7 w-7" />
      </motion.div>
    </FloatingElement>
  );
}

// Scroll indicator
function ScrollIndicator() {
  return (
    <motion.div
      className="absolute bottom-8 left-1/2 -translate-x-1/2"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.5, duration: 0.5 }}
    >
      <motion.div
        className="flex flex-col items-center gap-2 cursor-pointer"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        onClick={() => {
          document.getElementById('stats')?.scrollIntoView({ behavior: 'smooth' });
        }}
      >
        <span className="text-xs font-medium text-muted-foreground">Scroll to explore</span>
        <ChevronDown className="h-5 w-5 text-muted-foreground" />
      </motion.div>
    </motion.div>
  );
}

export function Hero({
  className,
  badge = "✨ Agentic AI Question Generation",
  heroTitle,
  description = "Generate unique, research-backed assessment questions that test deep understanding without plagiarism concerns — tailored to your exact needs through AI-guided conversation.",
  primaryCTA = { text: "Get Started", href: "/register" },
  secondaryCTA = { text: "Learn More", href: "#features" },
  ...props
}: HeroProps) {
  // Mouse tracking for cursor effect
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConfig = { damping: 30, stiffness: 150 };
  const cursorX = useSpring(mouseX, springConfig);
  const cursorY = useSpring(mouseY, springConfig);

  const handleMouseMove = React.useCallback((e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  }, [mouseX, mouseY]);

  return (
    <section
      className={cn(
        'relative min-h-screen overflow-hidden',
        // 'bg-gradient-to-br from-primary-50 via-white to-accent-50', // Removed light mode gradient
        // 'dark:from-gray-900 dark:via-black dark:to-gray-900', // Removed dark mode gradient overrides
        'bg-transparent', // Allow global background to show through
        className
      )}
      onMouseMove={handleMouseMove}
      {...props}
    >
      {/* Background Patterns */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8882_1px,transparent_1px),linear-gradient(to_bottom,#8882_1px,transparent_1px)] bg-[size:60px_60px] opacity-[0.03] dark:opacity-[0.05]" />
      
      {/* Gradient Orbs */}
      <GradientOrb 
        className="-left-40 -top-40 h-96 w-96 bg-primary-500/20 dark:bg-primary-500/10" 
        delay={0} 
      />
      <GradientOrb 
        className="-right-40 top-1/4 h-80 w-80 bg-accent-500/20 dark:bg-accent-500/10" 
        delay={2} 
      />
      <GradientOrb 
        className="-bottom-40 left-1/3 h-96 w-96 bg-primary-300/20 dark:bg-primary-300/10" 
        delay={4} 
      />

      {/* Cursor glow effect */}
      <motion.div
        className="pointer-events-none absolute hidden lg:block"
        style={{
          x: cursorX,
          y: cursorY,
          translateX: '-50%',
          translateY: '-50%',
        }}
      >
        <div className="h-64 w-64 rounded-full bg-gradient-to-r from-primary-500/5 via-accent-500/5 to-primary-500/5 blur-3xl" />
      </motion.div>

      <Container size="wide" className="relative pt-32 pb-24 lg:pt-40 lg:pb-32">
        <div className="mx-auto max-w-4xl text-center">
          {/* Badge */}
          <motion.div 
            className="mb-8 inline-flex"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Badge 
              variant="outline" 
              className="border-primary-200 dark:border-primary-500/30 bg-primary-100 dark:bg-primary-500/10 px-4 py-1.5 text-sm text-primary-700 dark:text-primary-400 backdrop-blur-sm"
            >
              {badge}
            </Badge>
          </motion.div>

          {/* Title */}
          <motion.h1 
            className="mb-6 text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl font-heading"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            {heroTitle || (
              <>
                Research-Backed
                <span className="block">
                  <GradientText 
                    from="from-primary-600" 
                    via="via-accent-600" 
                    to="to-primary-600"
                    className="dark:from-primary-400 dark:via-accent-400 dark:to-primary-400"
                  >
                    Question Generation
                  </GradientText>
                </span>
              </>
            )}
          </motion.h1>

          {/* Description */}
          <motion.p 
            className="mx-auto mb-10 max-w-2xl text-lg text-gray-300 sm:text-xl leading-relaxed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            {description}
          </motion.p>

          {/* CTAs */}
          <motion.div 
            className="flex flex-col items-center justify-center gap-4 sm:flex-row"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Link href={primaryCTA.href}>
              <Button 
                size="lg" 
                variant="gradient"
                className="group h-12 px-8"
              >
                {primaryCTA.text}
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href={secondaryCTA.href}>
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-8 text-base border-white/10 text-white hover:bg-white/5 hover:border-white/20 transition-all"
              >
                <BookOpen className="mr-2 h-4 w-4" />
                {secondaryCTA.text}
              </Button>
            </Link>
          </motion.div>

          {/* Value Highlights */}
          <motion.div 
            className="mt-16"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <div className="flex flex-wrap items-center justify-center gap-6 lg:gap-10">
              {[
                { icon: Shield, text: 'Plagiarism-Free', color: 'text-primary-600 dark:text-primary-400' },
                { icon: Search, text: 'Research-Driven', color: 'text-accent-600 dark:text-accent-400' },
                { icon: MessageSquare, text: 'Conversational AI', color: 'text-primary-600 dark:text-primary-400' },
              ].map((item, index) => (
                <motion.div 
                  key={item.text}
                  className="flex items-center gap-2 text-gray-300"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 + index * 0.1, duration: 0.3 }}
                >
                  <item.icon className={cn('h-5 w-5', item.color)} />
                  <span className="text-sm font-medium">{item.text}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Floating Icons */}
        <FloatingIcon 
          icon={Brain} 
          className="absolute left-[8%] top-[35%] hidden lg:block" 
          delay={0}
          color="primary"
        />
        <FloatingIcon 
          icon={FileQuestion} 
          className="absolute right-[8%] top-[30%] hidden lg:block" 
          delay={0.5}
          color="violet"
        />
        <FloatingIcon 
          icon={Sparkles} 
          className="absolute left-[12%] bottom-[28%] hidden lg:block" 
          delay={1}
          color="cyan"
        />
        <FloatingIcon 
          icon={Search} 
          className="absolute right-[12%] bottom-[25%] hidden lg:block" 
          delay={1.5}
          color="primary"
        />
      </Container>

      {/* Scroll Indicator */}
      <ScrollIndicator />

      {/* Bottom Gradient Fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/20 to-transparent" />
    </section>
  );
}
