'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

interface AuthContextValue {
  authenticated: boolean;
  ready: boolean;
  login: (password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = 'omnilog_preview_auth';

/**
 * Preview-mode owner auth.
 * When backend Route Handlers are wired up, replace with:
 *   GET  /api/auth/me
 *   POST /api/auth/login
 *   POST /api/auth/logout
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setAuthenticated(window.localStorage.getItem(STORAGE_KEY) === 'true');
    } catch {
      setAuthenticated(false);
    } finally {
      setReady(true);
    }
  }, []);

  const login = useCallback(async (password: string) => {
    if (!password.trim()) {
      return { ok: false, error: 'Enter any passphrase to unlock preview mode.' };
    }
    setAuthenticated(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // Ignore storage access errors
    }
    return { ok: true };
  }, []);

  const logout = useCallback(async () => {
    setAuthenticated(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  return (
    <AuthContext.Provider value={{ authenticated, ready, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
