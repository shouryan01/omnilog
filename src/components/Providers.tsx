'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '@/lib/auth';
import { LibraryBusProvider } from '@/lib/library-bus';
import { ThemeProvider } from '@/lib/theme';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LibraryBusProvider>{children}</LibraryBusProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
