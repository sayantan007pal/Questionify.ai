import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import '@/styles/globals.css';
import { Providers } from '@/components/providers';

const inter = Inter({ 
  subsets: ['latin'], 
  variable: '--font-inter',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
};

export const metadata: Metadata = {
  title: {
    default: 'Questionify.ai - Research-Backed Question Generation',
    template: '%s | Questionify.ai',
  },
  description:
    'Generate unique, research-backed assessment questions that test deep understanding without plagiarism concerns — tailored to your exact needs through AI-guided conversation.',
  keywords: [
    'AI question generation',
    'assessment questions',
    'plagiarism-free',
    'research-backed',
    'education technology',
    'exam creation',
    'quiz generator',
    'learning assessment',
  ],
  authors: [{ name: 'Questionify Team' }],
  creator: 'Questionify.ai',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://questionify.ai',
    title: 'Questionify.ai - Research-Backed Question Generation',
    description: 'Generate unique, research-backed assessment questions that test deep understanding without plagiarism concerns.',
    siteName: 'Questionify.ai',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Questionify.ai - Research-Backed Question Generation',
    description: 'Generate unique, research-backed assessment questions that test deep understanding without plagiarism concerns.',
    creator: '@questionify',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
