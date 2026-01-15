import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '@/styles/globals.css';
import { Providers } from '@/components/providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: {
    default: 'Questionify - AI-Powered Interview Platform',
    template: '%s | Questionify',
  },
  description:
    'Questionify is an AI-powered interview platform with Rubric-Based AI Evaluation for better hiring decisions.',
  keywords: ['interview', 'ai', 'evaluation', 'hiring', 'rubric'],
  authors: [{ name: 'Questionify Team' }],
  viewport: 'width=device-width, initial-scale=1',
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
