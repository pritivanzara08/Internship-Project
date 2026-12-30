// src/contexts/AuthContext.tsx
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface User {
  uid: string;
  email: string | null;
  role: 'admin' | 'customer'; // Extend roles as needed
  name?: string;
}

interface AuthContextProps {
  user: User | null;
  signup: (email: string, password: string, role: 'admin' | 'user') => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const mapUser = (u: { id: string; email: string | null; role: string; name?: string | null }): User => ({
    uid: u.id,
    name: u.name || '',
    email: u.email,
    role: (u.role as string).toLowerCase() as 'admin' | 'customer',
  });

  // Signup via Api
  const signup = async (email: string, password: string, role: 'admin' | 'user') => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password, role }),
    });
    if (!res.ok) {
      throw new Error('Signup failed');
    }
    const data = await res.json();
    setUser(mapUser(data.user));
  };

  // Login via Api
  const login = async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error('Login failed');
    }
    const data = await res.json();
    setUser(mapUser(data.user));
  };

  // Logout via Api
  const logout = async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    setUser(null);
  };

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/user', {
        method: 'GET',
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.user) {
          setUser(mapUser(data.user));
          return;
        }
      }
      setUser(null);
    } catch (error) {
      setUser(null);
      console.error('Error fetching user:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Hydrate on Load
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  return (
    <AuthContext.Provider value={{ user, signup, login, logout, refreshUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
