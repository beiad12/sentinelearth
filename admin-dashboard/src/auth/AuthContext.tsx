import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { adminApi } from '../api/client';

interface AuthState {
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

const TOKEN_KEY = 'se_admin_access_token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const value = useMemo<AuthState>(
    () => ({
      isAuthenticated,
      login: async (email: string, password: string) => {
        const res = await adminApi.login(email, password);
        if (res.data.user?.role !== 'admin') {
          throw new Error('This account does not have admin access.');
        }
        localStorage.setItem(TOKEN_KEY, res.data.accessToken);
        setIsAuthenticated(true);
      },
      logout: () => {
        localStorage.removeItem(TOKEN_KEY);
        setIsAuthenticated(false);
      },
    }),
    [isAuthenticated],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
