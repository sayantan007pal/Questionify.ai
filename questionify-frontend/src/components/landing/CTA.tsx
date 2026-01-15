'use client';

/**
 * CTA Component
 * Premium call-to-action section with animations
 */

import * as React from 'react';
import Link from 'next/link';
import { motion, useInView } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/button';
import { ArrowRight, Sparkles, Shield, Search, Zap } from 'lucide-react';

interface CTAProps extends React.HTMLAttributes<HTMLElement> {
  title?: string;
  description?: string;
  primaryCTA?: { text: string; href: string };
  secondaryCTA?: { text: string; href: string };
}

export function CTA({
  className,
  title = "Ready to create original assessments?",
  description = "Start generating research-backed, plagiarism-free questions tailored to your exact specifications.",
  primaryCTA = { text: "Get Started", href: "/register" },
  secondaryCTA = { text: "Learn More", href: "#features" },
  ...props
}: CTAProps) {
  const ref = React.useRef<HTMLElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.3 });

  return (
    <section
      ref={ref}
      className={cn(
        'relative overflow-hidden py-24 lg:py-32',
        className
      )}
      {...props}
    >
      {/* Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-violet-600 to-cyan-600" />
      
      {/* Animated gradient overlay */}
      <motion.div 
        className="absolute inset-0 bg-gradient-to-r from-blue-600/50 via-violet-600/50 to-blue-600/50"
        animate={{
          backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: 'linear',
        }}
        style={{ backgroundSize: '200% 100%' }}
      />
      
      {/* Pattern overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:60px_60px]" />
      
      {/* Glow effects */}
      <div className="absolute -left-40 top-0 h-80 w-80 rounded-full bg-white/10 blur-[100px]" />
      <div className="absolute -right-40 bottom-0 h-80 w-80 rounded-full bg-white/10 blur-[100px]" />

      <Container size="wide" className="relative text-center">
        {/* Icon */}
        <motion.div 
          className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={isInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.5 }}
          transition={{ duration: 0.5 }}
        >
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Sparkles className="h-8 w-8 text-white" />
          </motion.div>
        </motion.div>

        {/* Title */}
        <motion.h2 
          className="mx-auto mb-4 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          {title}
        </motion.h2>

        {/* Description */}
        <motion.p 
          className="mx-auto mb-10 max-w-xl text-lg text-white/80"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          {description}
        </motion.p>

        {/* CTAs */}
        <motion.div 
          className="flex flex-col items-center justify-center gap-4 sm:flex-row"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Link href={primaryCTA.href}>
            <Button
              size="lg"
              className="group h-12 px-8 text-base font-semibold bg-white text-blue-600 hover:bg-white/90 shadow-lg shadow-black/20 hover:shadow-xl transition-all"
            >
              {primaryCTA.text}
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </Link>
          <Link href={secondaryCTA.href}>
            <Button
              size="lg"
              variant="ghost"
              className="h-12 px-8 text-base text-white border border-white/30 hover:bg-white/10 hover:text-white"
            >
              {secondaryCTA.text}
            </Button>
          </Link>
        </motion.div>

        {/* Trust indicators */}
        <motion.div 
          className="mt-10 flex flex-wrap items-center justify-center gap-6"
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          {[
            { icon: Search, text: 'Research-backed' },
            { icon: Shield, text: 'Plagiarism-free' },
            { icon: Zap, text: 'AI-powered' },
          ].map((item) => (
            <div key={item.text} className="flex items-center gap-2 text-white/70">
              <item.icon className="h-4 w-4" />
              <span className="text-sm font-medium">{item.text}</span>
            </div>
          ))}
        </motion.div>
      </Container>
    </section>
  );
}
