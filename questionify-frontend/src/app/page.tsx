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
  ValueProposition,
  UseCases,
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

        {/* Key Benefits Stats Section */}
        <Stats />

        {/* Features Section */}
        <Features />

        {/* How It Works Section */}
        <HowItWorks />

        {/* Value Proposition / Blue Ocean Section */}
        <ValueProposition />

        {/* Use Cases Section */}
        <UseCases />

        {/* CTA Section */}
        <CTA />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
