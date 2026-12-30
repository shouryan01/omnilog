'use client';

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';

interface LibraryBusValue {
  version: number;
  bump: () => void;
  quickAddOpen: boolean;
  openQuickAdd: () => void;
  closeQuickAdd: () => void;
}

const LibraryBusContext = createContext<LibraryBusValue | null>(null);

export function LibraryBusProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const openQuickAdd = useCallback(() => setQuickAddOpen(true), []);
  const closeQuickAdd = useCallback(() => setQuickAddOpen(false), []);

  return (
    <LibraryBusContext.Provider
      value={{
        version,
        bump,
        quickAddOpen,
        openQuickAdd,
        closeQuickAdd,
      }}
    >
      {children}
    </LibraryBusContext.Provider>
  );
}

export function useLibraryBus(): LibraryBusValue {
  const ctx = useContext(LibraryBusContext);
  if (!ctx) {
    throw new Error('useLibraryBus must be used within LibraryBusProvider');
  }
  return ctx;
}
