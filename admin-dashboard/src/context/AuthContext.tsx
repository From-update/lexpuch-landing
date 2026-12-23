import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, tokenStore } from '../lib/api';
import type { ApiEnvelope, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  darkMode: boolean;
  toggleDarkMode: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  hasRole: (role: string) => boolean;
  hasPermission: (perm: string) => boolean;
  hasPageAccess: (pageKey: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('lexpunch_theme') === 'dark');

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('lexpunch_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const refreshProfile = async () => {
    if (!tokenStore.getAccess()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get<ApiEnvelope<UserProfile>>('/auth/me');
      setUser(res.data.data);
    } catch {
      tokenStore.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshProfile();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post<
      ApiEnvelope<{ accessToken: string; refreshToken: string; user: UserProfile }>
    >('/auth/login', { email, password, platform: 'WEB' });
    const { accessToken, refreshToken, user: loggedIn } = res.data.data;
    tokenStore.setTokens(accessToken, refreshToken);
    setUser(loggedIn);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout', { refreshToken: tokenStore.getRefresh() });
    } catch {
      // Ignore logout network error
    } finally {
      tokenStore.clear();
      setUser(null);
    }
  };

  const hasRole = (role: string) => Boolean(user?.roles.includes(role));
  const hasPermission = (perm: string) => Boolean(user?.platformAdmin || user?.permissions.includes(perm));
  const hasPageAccess = (pageKey: string) => {
    if (!user) return false;
    if (user.platformAdmin || !user.enabledPages) return true;
    return user.enabledPages.includes(pageKey);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        darkMode,
        toggleDarkMode: () => setDarkMode((d) => !d),
        login,
        logout,
        refreshProfile,
        hasRole,
        hasPermission,
        hasPageAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
