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
import { Badge } from '@/components/ui/badge';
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
      <div className="absolute inset-0 bg-gradient-to-br from-primary-900/50 to-accent-900/50" />
      
      {/* Animated gradient overlay */}
      <motion.div 
        className="absolute inset-0 bg-gradient-to-r from-primary-900/30 via-accent-900/30 to-primary-900/30"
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
        {/* Badge */}
        <motion.div 
          className="mx-auto mb-8 inline-flex"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.5 }}
        >
          <Badge 
            variant="outline" 
            className="border-white/30 bg-white/10 px-4 py-1.5 text-sm text-white backdrop-blur-sm hover:bg-white/20"
          >
            <Sparkles className="mr-2 h-3.5 w-3.5" />
            Start generating today
          </Badge>
        </motion.div>

        {/* Title */}
        <motion.h2 
          className="mx-auto mb-6 max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl font-heading"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          {title}
        </motion.h2>

        {/* Description */}
        <motion.p 
          className="mx-auto mb-10 max-w-xl text-lg text-white/90 sm:text-xl leading-relaxed"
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
              className="group h-12 px-8 text-base font-semibold bg-white text-primary-600 hover:bg-white/90 shadow-lg shadow-black/20 hover:shadow-xl transition-all"
            >
              {primaryCTA.text}
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </Link>
          <Link href={secondaryCTA.href}>
            <Button
              size="lg"
              variant="outline"
              className="h-12 px-8 text-base text-white border-white/30 hover:bg-white/10 hover:text-white hover:border-white/50 bg-transparent transition-all"
            >
              {secondaryCTA.text}
            </Button>
          </Link>
        </motion.div>

        {/* Trust indicators */}
        <motion.div 
          className="mt-12 flex flex-wrap items-center justify-center gap-8"
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          {[
            { icon: Search, text: 'No credit card required' },
            { icon: Shield, text: 'Cancel anytime' },
          ].map((item) => (
            <div key={item.text} className="flex items-center gap-2 text-white/80">
              <item.icon className="h-4 w-4" />
              <span className="text-sm font-medium">{item.text}</span>
            </div>
          ))}
        </motion.div>
      </Container>
    </section>
  );
}
