import type { Metadata } from 'next';
import { Providers } from './providers';
import '@/styles/globals.css';
import '@/design-system/tokens.css';

export const metadata: Metadata = {
  title: 'Questionify - AI-Powered Question Generation',
  description: 'Generate unique, research-backed assessment questions through AI, eliminating plagiarism while ensuring comprehensive concept coverage.',
  keywords: ['AI', 'question generation', 'education', 'assessment', 'quiz maker'],
  authors: [{ name: 'Questionify' }],
  openGraph: {
    title: 'Questionify - AI-Powered Question Generation',
    description: 'Generate unique, research-backed assessment questions through AI.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-white dark:bg-dark-900 antialiased">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
