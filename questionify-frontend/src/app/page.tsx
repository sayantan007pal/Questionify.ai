/**
 * Landing Page
 * Main entry point for the Questionify.ai marketing website
 */

import { Navbar, Footer } from '@/components/layout';
import {
  Hero,
  Features,
  Stats,
  HowItWorks,
  Testimonials,
  Pricing,
  CTA,
} from '@/components/landing';

export default function HomePage() {
  return (
    <div className="dark bg-slate-950 min-h-screen">
      {/* Navigation */}
      <Navbar variant="transparent" />

      <main>
        {/* Hero Section */}
        <Hero />

        {/* Stats Section */}
        <Stats />

        {/* Features Section */}
        <Features />

        {/* How It Works Section */}
        <HowItWorks />

        {/* Testimonials Section */}
        <Testimonials />

        {/* Pricing Section */}
        <Pricing />

        {/* CTA Section */}
        <CTA />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
