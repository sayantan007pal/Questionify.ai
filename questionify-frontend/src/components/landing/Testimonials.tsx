/**
 * Testimonials Component
 * Customer testimonials section
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Star, Quote } from 'lucide-react';

interface Testimonial {
  id: string;
  content: string;
  author: {
    name: string;
    role: string;
    company: string;
    avatar?: string;
  };
  rating?: number;
}

interface TestimonialsProps extends React.HTMLAttributes<HTMLElement> {
  /** Section badge text */
  badge?: string;
  /** Section title */
  title?: string;
  /** Section description */
  description?: string;
  /** Testimonials to display */
  testimonials?: Testimonial[];
}

const defaultTestimonials: Testimonial[] = [
  {
    id: '1',
    content: "Questionify transformed our hiring process. We've reduced time-to-hire by 60% while making more consistent, data-driven decisions. The AI evaluation is incredibly accurate.",
    author: {
      name: 'Sarah Chen',
      role: 'VP of Engineering',
      company: 'TechCorp',
    },
    rating: 5,
  },
  {
    id: '2',
    content: "The rubric-based approach ensures every candidate is evaluated fairly. Our hiring managers love the detailed insights and our candidates appreciate the structured feedback.",
    author: {
      name: 'Michael Rodriguez',
      role: 'Head of Talent',
      company: 'ScaleUp Inc',
    },
    rating: 5,
  },
  {
    id: '3',
    content: "We've interviewed over 500 candidates using Questionify. The consistency and quality of evaluations is remarkable. It's now an essential part of our hiring toolkit.",
    author: {
      name: 'Emily Watson',
      role: 'Director of HR',
      company: 'Growth Labs',
    },
    rating: 5,
  },
];

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  const initials = testimonial.author.name
    .split(' ')
    .map((n) => n[0])
    .join('');

  return (
    <Card className="relative overflow-hidden border-slate-800 bg-slate-900/80 p-6 backdrop-blur-sm transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10">
      {/* Quote Icon */}
      <Quote className="absolute right-4 top-4 h-8 w-8 text-primary/20" />
      
      {/* Rating */}
      {testimonial.rating && (
        <div className="mb-4 flex gap-1">
          {Array.from({ length: testimonial.rating }).map((_, i) => (
            <Star key={i} className="h-4 w-4 fill-warning text-warning" />
          ))}
        </div>
      )}

      {/* Content */}
      <p className="mb-6 text-slate-300 leading-relaxed">
        "{testimonial.content}"
      </p>

      {/* Author */}
      <div className="flex items-center gap-3">
        <Avatar className="h-10 w-10">
          {testimonial.author.avatar && (
            <AvatarImage src={testimonial.author.avatar} alt={testimonial.author.name} />
          )}
          <AvatarFallback className="bg-primary/20 text-primary text-sm">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div>
          <div className="font-semibold text-white">{testimonial.author.name}</div>
          <div className="text-sm text-slate-400">
            {testimonial.author.role} at {testimonial.author.company}
          </div>
        </div>
      </div>
    </Card>
  );
}

export function Testimonials({
  className,
  badge = "Testimonials",
  title = "Loved by hiring teams everywhere",
  description = "See what our customers are saying about how Questionify has transformed their interview process.",
  testimonials = defaultTestimonials,
  ...props
}: TestimonialsProps) {
  return (
    <Section
      id="testimonials"
      className={cn('bg-slate-900/50', className)}
      {...props}
    >
      <Container>
        {/* Section Header */}
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <Badge variant="outline" className="mb-4 border-cyan/30 bg-cyan/10 text-cyan">
            {badge}
          </Badge>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {title}
          </h2>
          <p className="text-lg text-slate-400">
            {description}
          </p>
        </div>

        {/* Testimonials Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <div
              key={testimonial.id}
              className="animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <TestimonialCard testimonial={testimonial} />
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}
