'use client';

/**
 * Pricing Component
 * Pricing plans display section
 */

import * as React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Check, X } from 'lucide-react';

interface PricingFeature {
  text: string;
  included: boolean;
}

interface PricingPlan {
  id: string;
  name: string;
  description: string;
  price: {
    monthly: string;
    yearly: string;
  };
  features: PricingFeature[];
  cta: {
    text: string;
    href: string;
  };
  popular?: boolean;
}

interface PricingProps extends React.HTMLAttributes<HTMLElement> {
  /** Section badge text */
  badge?: string;
  /** Section title */
  title?: string;
  /** Section description */
  description?: string;
  /** Pricing plans */
  plans?: PricingPlan[];
}

const defaultPlans: PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    description: 'Perfect for small teams getting started with AI interviews.',
    price: {
      monthly: '$49',
      yearly: '$39',
    },
    features: [
      { text: 'Up to 50 interviews/month', included: true },
      { text: '3 custom rubrics', included: true },
      { text: 'Basic AI evaluation', included: true },
      { text: 'Email support', included: true },
      { text: 'Team collaboration', included: false },
      { text: 'Advanced analytics', included: false },
      { text: 'API access', included: false },
    ],
    cta: { text: 'Start Free Trial', href: '/register' },
  },
  {
    id: 'professional',
    name: 'Professional',
    description: 'For growing teams that need more power and collaboration.',
    price: {
      monthly: '$149',
      yearly: '$119',
    },
    features: [
      { text: 'Up to 200 interviews/month', included: true },
      { text: 'Unlimited rubrics', included: true },
      { text: 'Advanced AI evaluation', included: true },
      { text: 'Priority support', included: true },
      { text: 'Team collaboration', included: true },
      { text: 'Advanced analytics', included: true },
      { text: 'API access', included: false },
    ],
    cta: { text: 'Start Free Trial', href: '/register' },
    popular: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'Custom solutions for large organizations with complex needs.',
    price: {
      monthly: 'Custom',
      yearly: 'Custom',
    },
    features: [
      { text: 'Unlimited interviews', included: true },
      { text: 'Unlimited rubrics', included: true },
      { text: 'Custom AI models', included: true },
      { text: 'Dedicated support', included: true },
      { text: 'Advanced collaboration', included: true },
      { text: 'Custom analytics', included: true },
      { text: 'Full API access', included: true },
    ],
    cta: { text: 'Contact Sales', href: '/contact' },
  },
];

function PricingCard({ plan, billingPeriod }: { plan: PricingPlan; billingPeriod: 'monthly' | 'yearly' }) {
  const price = plan.price[billingPeriod];
  
  return (
    <Card
      className={cn(
        'relative flex flex-col overflow-hidden border-slate-800 bg-slate-900/80 p-6 backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:shadow-primary/10',
        plan.popular && 'border-primary shadow-lg shadow-primary/20'
      )}
    >
      {/* Popular Badge */}
      {plan.popular && (
        <div className="absolute -right-12 top-6 rotate-45 bg-primary px-12 py-1 text-xs font-semibold text-primary-foreground">
          Popular
        </div>
      )}

      {/* Plan Info */}
      <div className="mb-6">
        <h3 className="mb-2 text-xl font-semibold text-white">{plan.name}</h3>
        <p className="text-sm text-slate-400">{plan.description}</p>
      </div>

      {/* Price */}
      <div className="mb-6">
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-bold text-white">{price}</span>
          {price !== 'Custom' && (
            <span className="text-slate-400">/{billingPeriod === 'monthly' ? 'mo' : 'mo'}</span>
          )}
        </div>
        {billingPeriod === 'yearly' && price !== 'Custom' && (
          <p className="mt-1 text-sm text-success">Save 20% with yearly billing</p>
        )}
      </div>

      {/* Features */}
      <ul className="mb-8 flex-1 space-y-3">
        {plan.features.map((feature) => (
          <li key={feature.text} className="flex items-center gap-3 text-sm">
            {feature.included ? (
              <Check className="h-4 w-4 shrink-0 text-success" />
            ) : (
              <X className="h-4 w-4 shrink-0 text-slate-600" />
            )}
            <span className={cn(feature.included ? 'text-slate-300' : 'text-slate-600')}>
              {feature.text}
            </span>
          </li>
        ))}
      </ul>

      {/* CTA */}
      <Link href={plan.cta.href}>
        <Button
          className={cn('w-full', plan.popular ? 'btn-shine' : '')}
          variant={plan.popular ? 'default' : 'outline'}
        >
          {plan.cta.text}
        </Button>
      </Link>
    </Card>
  );
}

export function Pricing({
  className,
  badge = "Pricing",
  title = "Simple, transparent pricing",
  description = "Choose the plan that fits your team. All plans include a 14-day free trial.",
  plans = defaultPlans,
  ...props
}: PricingProps) {
  const [billingPeriod, setBillingPeriod] = React.useState<'monthly' | 'yearly'>('monthly');

  return (
    <Section
      id="pricing"
      className={cn('bg-slate-950', className)}
      {...props}
    >
      <Container>
        {/* Section Header */}
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <Badge variant="outline" className="mb-4 border-success/30 bg-success/10 text-success">
            {badge}
          </Badge>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {title}
          </h2>
          <p className="text-lg text-slate-400">
            {description}
          </p>
        </div>

        {/* Billing Toggle */}
        <div className="mb-12 flex items-center justify-center gap-4">
          <button
            onClick={() => setBillingPeriod('monthly')}
            className={cn(
              'text-sm font-medium transition-colors',
              billingPeriod === 'monthly' ? 'text-white' : 'text-slate-400 hover:text-white'
            )}
          >
            Monthly
          </button>
          <button
            onClick={() => setBillingPeriod(billingPeriod === 'monthly' ? 'yearly' : 'monthly')}
            className={cn(
              'relative h-6 w-11 rounded-full transition-colors',
              billingPeriod === 'yearly' ? 'bg-primary' : 'bg-slate-700'
            )}
          >
            <span
              className={cn(
                'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
                billingPeriod === 'yearly' ? 'left-[22px]' : 'left-0.5'
              )}
            />
          </button>
          <button
            onClick={() => setBillingPeriod('yearly')}
            className={cn(
              'text-sm font-medium transition-colors',
              billingPeriod === 'yearly' ? 'text-white' : 'text-slate-400 hover:text-white'
            )}
          >
            Yearly
            <Badge variant="success" className="ml-2">
              -20%
            </Badge>
          </button>
        </div>

        {/* Pricing Cards */}
        <div className="grid gap-6 lg:grid-cols-3">
          {plans.map((plan, index) => (
            <div
              key={plan.id}
              className="animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <PricingCard plan={plan} billingPeriod={billingPeriod} />
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}
