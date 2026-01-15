/**
 * Landing Page
 * Premium landing page for Questionify.ai
 * Apple-grade design with cinematic animations
 */

import { Navbar, Footer } from '@/components/layout';
import {
  Hero,
  Features,
  TrustIndicators,
  HowItWorks,
  ValueProposition,
  UseCases,
  CTA,
} from '@/components/landing';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-transparent">
      {/* Navigation */}
      <Navbar variant="transparent" />

      <main>
        {/* Hero Section */}
        <Hero />

        {/* Trust Indicators / Key Benefits */}
        <TrustIndicators />

        {/* Features Section */}
        <Features />

        {/* How It Works Section */}
        <HowItWorks />

        {/* Blue Ocean Strategy / Value Proposition */}
        <ValueProposition />

        {/* Use Cases Section */}
        <UseCases />

        {/* Final CTA Section */}
        <CTA />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
