'use client';

/**
 * Providers Wrapper
 * Combines Redux, Theme, and other providers
 */

import { Provider } from 'react-redux';
import { ThemeProvider } from 'next-themes';
import { store } from '@/store';

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <Provider store={store}>
      <ThemeProvider
        attribute="class"
        defaultTheme="dark"
        forcedTheme="dark"
        disableTransitionOnChange={false}
      >
        {children}
      </ThemeProvider>
    </Provider>
  );
}
