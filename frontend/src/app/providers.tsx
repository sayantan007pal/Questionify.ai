'use client';

import { Provider } from 'react-redux';
import { ThemeProvider } from 'next-themes';
import { Toaster } from 'react-hot-toast';
import { store } from '@/store';

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <Provider store={store}>
      {/* Follows the device's light or dark setting until the user picks one. */}
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'rgb(var(--q-surface))',
              color: 'rgb(var(--q-fg))',
              border: '1px solid rgb(var(--q-line))',
              borderRadius: '0.75rem',
              boxShadow: 'var(--q-shadow-lg)',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: 'rgb(var(--q-success))', secondary: 'rgb(var(--q-surface))' } },
            error: { iconTheme: { primary: 'rgb(var(--q-danger))', secondary: 'rgb(var(--q-surface))' } },
          }}
        />
      </ThemeProvider>
    </Provider>
  );
}
