import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/apiClient';

interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: string;
  organization?: {
    id: string;
    name: string;
    slug: string;
  };
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, pass: string, rememberSession?: boolean) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Immediately hydrate from localStorage so page reload has ZERO logout or flicker
  const [user, setUser] = useState<User | null>(() => {
    try {
      const savedUser = localStorage.getItem('gp_user');
      const savedToken = localStorage.getItem('gp_token');
      if (savedUser && savedToken) {
        return JSON.parse(savedUser);
      }
    } catch (e) {
      // storage unavailable
    }
    return null;
  });

  const [loading, setLoading] = useState<boolean>(() => {
    try {
      const savedUser = localStorage.getItem('gp_user');
      const savedToken = localStorage.getItem('gp_token');
      // If we already have saved credentials, do not block rendering with a loader
      if (savedUser && savedToken) {
        return false;
      }
    } catch (e) {}
    return false;
  });

  useEffect(() => {
    // Register callback to synchronize auth state if token refresh fails
    api.setAuthFailureCallback(() => {
      try {
        localStorage.removeItem('gp_token');
        localStorage.removeItem('gp_user');
      } catch (e) {}
      setUser(null);
    });

    async function initAuth() {
      const token = api.getToken();
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        console.log('[AuthContext] initAuth: validating session with token from localStorage...');
        const profile = await api.getMe();
        console.log('[AuthContext] initAuth success: user profile hydrated', profile);
        setUser(profile);
      } catch (err: any) {
        console.warn('[AuthContext] initAuth validation failed, clearing session:', err.message);
        try {
          localStorage.removeItem('gp_token');
          localStorage.removeItem('gp_user');
        } catch (e) {}
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    initAuth();
  }, []);

  const login = async (email: string, pass: string, rememberSession: boolean = true) => {
    const res = await api.login(email, pass, rememberSession);
    setUser(res.user);
  };

  const logout = () => {
    api.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
