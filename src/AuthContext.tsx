import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from './types';

interface AuthContextType {
  user: User | null;
  login: (email: string, password?: string, role?: UserRole) => Promise<void>;
  register: (email: string, role: UserRole, extraData?: any, creatorEmail?: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('auth_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password?: string, role: UserRole = 'supplier') => {
    const response = await fetch('/api/auth/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Usuario no encontrado');
    }

    const { user: userData } = await response.json();

    const newUser: User = {
      id: userData.id,
      email: userData.email,
      role: role,
      supplierId: role === 'supplier' ? userData.id : undefined,
      isMaster: userData.isMaster
    };
    
    setUser(newUser);
    localStorage.setItem('auth_user', JSON.stringify(newUser));
  };

  const register = async (email: string, role: UserRole, extraData?: any, creatorEmail?: string) => {
    const endpoint = role === 'supplier' ? '/api/suppliers' : '/api/admins';
    const body = role === 'supplier' 
      ? { ...extraData, email } 
      : { email, creatorEmail, password: extraData?.password };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Error en el registro');
    }
    
    // We don't auto-login here to follow the logical flow: Register -> Login
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('auth_user');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
