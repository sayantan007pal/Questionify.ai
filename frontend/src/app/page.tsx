'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Sparkles, 
  ArrowRight, 
  Brain, 
  Shield, 
  Zap, 
  FileText,
  CheckCircle,
  ChevronDown 
} from 'lucide-react';
import Link from 'next/link';

// Hero Section
function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 via-transparent to-secondary-500/10" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary-500/20 rounded-full blur-3xl" />
      
      <div className="container mx-auto px-6 py-20 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center max-w-4xl mx-auto"
        >
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/10 border border-primary-500/20 mb-8"
          >
            <Sparkles className="w-4 h-4 text-primary-500" />
            <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
              AI-Powered Question Generation
            </span>
          </motion.div>

          {/* Headline */}
          <h1 className="text-5xl md:text-7xl font-bold mb-6">
            <span className="gradient-text">Questionify</span>
          </h1>
          
          <p className="text-xl md:text-2xl text-dark-600 dark:text-dark-300 mb-4 font-medium">
            Generate Unique, Research-Backed Assessment Questions
          </p>
          
          <p className="text-lg text-dark-500 dark:text-dark-400 mb-10 max-w-2xl mx-auto">
            Create original questions that test deep understanding, not memorization. 
            Our AI researches existing content to ensure your questions are unique and plagiarism-free.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/generate">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="btn-primary btn-lg group"
              >
                Educational Questions
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </motion.button>
            </Link>
            <Link href="/generate-coding">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="btn-outline btn-lg"
              >
                Coding Questions
              </motion.button>
            </Link>
          </div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <ChevronDown className="w-8 h-8 text-dark-400" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

// Features Section
function Features() {
  const features = [
    {
      icon: Brain,
      title: 'AI-Powered Research',
      description: 'Our AI analyzes existing questions across the web to ensure your generated content is unique and original.',
      color: 'bg-primary-500',
    },
    {
      icon: Shield,
      title: 'Plagiarism Prevention',
      description: 'Every question is synthesized from scratch, never copied. Test concepts without duplicating existing content.',
      color: 'bg-secondary-500',
    },
    {
      icon: Zap,
      title: 'Deep Understanding',
      description: 'Questions test conceptual understanding, application, and analysis—not surface-level recall.',
      color: 'bg-accent-500',
    },
    {
      icon: FileText,
      title: 'Multiple Formats',
      description: 'Export to PDF, DOCX, JSON, or CSV. Professional formatting ready for immediate use.',
      color: 'bg-yellow-500',
    },
  ];

  return (
    <section className="py-24 bg-dark-50 dark:bg-dark-800/50">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Why Choose Questionify?
          </h2>
          <p className="text-dark-500 dark:text-dark-400 max-w-2xl mx-auto">
            Built for educators, trainers, and content creators who need original, high-quality assessments.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="card-hover p-6"
            >
              <div className={`w-12 h-12 ${feature.color} rounded-xl flex items-center justify-center mb-4`}>
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
              <p className="text-dark-500 dark:text-dark-400">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// How It Works Section
function HowItWorks() {
  const steps = [
    {
      number: '01',
      title: 'Paste Your Content',
      description: 'Upload or paste the source material you want to create questions from.',
    },
    {
      number: '02',
      title: 'Specify Requirements',
      description: 'Set your topic, difficulty level, question types, and any specific needs.',
    },
    {
      number: '03',
      title: 'AI Research & Generate',
      description: 'Our AI researches existing questions and synthesizes unique new ones.',
    },
    {
      number: '04',
      title: 'Review & Download',
      description: 'Review generated questions, refine with AI assistance, and export.',
    },
  ];

  return (
    <section className="py-24">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            How It Works
          </h2>
          <p className="text-dark-500 dark:text-dark-400 max-w-2xl mx-auto">
            Four simple steps to create professional-grade assessment questions.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="relative"
            >
              <div className="text-6xl font-bold text-primary-500/20 mb-4">
                {step.number}
              </div>
              <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
              <p className="text-dark-500 dark:text-dark-400">{step.description}</p>
              
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-full w-full h-0.5 bg-gradient-to-r from-primary-500/50 to-transparent" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// CTA Section
function CTA() {
  return (
    <section className="py-24 bg-gradient-to-r from-primary-600 to-secondary-600">
      <div className="container mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Create Unique Questions?
          </h2>
          <p className="text-white/80 mb-8 max-w-2xl mx-auto">
            Join educators and content creators who trust Questionify for their assessment needs.
          </p>
          <Link href="/register">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-white text-primary-600 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-white/90 transition-colors"
            >
              Get Started Free
            </motion.button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

// Footer
function Footer() {
  return (
    <footer className="py-12 border-t border-dark-200 dark:border-dark-700">
      <div className="container mx-auto px-6">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary-500" />
            <span className="text-xl font-bold gradient-text">Questionify</span>
          </div>
          <p className="text-dark-500 dark:text-dark-400 text-sm">
            © 2024 Questionify. All rights reserved.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-dark-500 hover:text-primary-500 transition-colors">
              Privacy
            </a>
            <a href="#" className="text-dark-500 hover:text-primary-500 transition-colors">
              Terms
            </a>
            <a href="#" className="text-dark-500 hover:text-primary-500 transition-colors">
              Contact
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

// Main Page
export default function HomePage() {
  return (
    <main className="min-h-screen">
      <Hero />
      <Features />
      <HowItWorks />
      <CTA />
      <Footer />
    </main>
  );
}
