'use client';

/**
 * Motion Components
 * Reusable framer-motion components for animations
 */

import * as React from 'react';
import { motion, type Variants, useInView, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

// Fade up animation for sections and cards
export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
  },
};

// Fade in animation
export const fadeInVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: { duration: 0.5, ease: 'easeOut' }
  },
};

// Scale animation
export const scaleVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { 
    opacity: 1, 
    scale: 1,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
  },
};

// Stagger container for grid animations
export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
};

// Stagger item for grid animations
export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
  },
};

// Slide in from left
export const slideInLeftVariants: Variants = {
  hidden: { opacity: 0, x: -30 },
  visible: { 
    opacity: 1, 
    x: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
  },
};

// Slide in from right
export const slideInRightVariants: Variants = {
  hidden: { opacity: 0, x: 30 },
  visible: { 
    opacity: 1, 
    x: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
  },
};

interface MotionWrapperProps {
  children: React.ReactNode;
  className?: string;
  variants?: Variants;
  delay?: number;
  once?: boolean;
  amount?: number | 'some' | 'all';
}

/**
 * MotionSection - Scroll-triggered section animations
 */
export function MotionSection({
  children,
  className,
  variants = fadeUpVariants,
  delay = 0,
  once = true,
  amount = 0.2,
}: MotionWrapperProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once, amount });
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={isInView ? 'visible' : 'hidden'}
      variants={variants}
      className={className}
      style={{ transitionDelay: `${delay}s` }}
    >
      {children}
    </motion.div>
  );
}

/**
 * MotionCard - Card with hover effects
 */
interface MotionCardProps {
  children: React.ReactNode;
  className?: string;
  hoverScale?: number;
  hoverY?: number;
}

export function MotionCard({
  children,
  className,
  hoverScale = 1.02,
  hoverY = -4,
}: MotionCardProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      whileHover={{ scale: hoverScale, y: hoverY }}
      transition={{ duration: 0.2, ease: 'easeOut' as const }}
    >
      {children}
    </motion.div>
  );
}

/**
 * MotionGrid - Staggered grid animation container
 */
interface MotionGridProps {
  children: React.ReactNode;
  className?: string;
  once?: boolean;
  amount?: number;
}

export function MotionGrid({
  children,
  className,
  once = true,
  amount = 0.1,
}: MotionGridProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once, amount });
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={isInView ? 'visible' : 'hidden'}
      variants={staggerContainerVariants}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * MotionGridItem - Individual grid item with stagger animation
 */
export function MotionGridItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div variants={staggerItemVariants} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * GradientText - Animated gradient text
 */
export function GradientText({
  children,
  className,
  from = 'from-blue-600',
  via = 'via-violet-600',
  to = 'to-cyan-600',
  animate = false,
}: {
  children: React.ReactNode;
  className?: string;
  from?: string;
  via?: string;
  to?: string;
  animate?: boolean;
}) {
  return (
    <span
      className={cn(
        'bg-gradient-to-r bg-clip-text text-transparent',
        from,
        via,
        to,
        animate && 'animate-gradient-shift bg-[length:200%_auto]',
        className
      )}
    >
      {children}
    </span>
  );
}

/**
 * FloatingElement - Element with floating animation
 */
export function FloatingElement({
  children,
  className,
  delay = 0,
  duration = 3,
  distance = 10,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  distance?: number;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      animate={{
        y: [-distance, distance, -distance],
      }}
      transition={{
        duration,
        repeat: Infinity,
        ease: 'easeInOut',
        delay,
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * ParallaxElement - Parallax scrolling effect
 * @param speed - Controls parallax intensity (0 = no movement, 1 = full scroll speed)
 */
export function ParallaxElement({
  children,
  className,
  speed: _speed = 0.5,
}: {
  children: React.ReactNode;
  className?: string;
  /** Parallax speed multiplier (currently simplified for performance) */
  speed?: number;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  // Note: Full parallax implementation with useScroll/useTransform 
  // would require a ref and more complex setup.
  // This simplified version provides smooth scroll-based fade-in effect.
  return (
    <motion.div
      className={className}
      style={{
        willChange: 'transform',
      }}
      initial={{ y: 20, opacity: 0 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.6, ease: 'easeOut' as const }}
    >
      {children}
    </motion.div>
  );
}
