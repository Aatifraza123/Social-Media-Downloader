import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const initRef = useRef(false);

  const checkAuth = useCallback(async () => {
    // Only check if we have a token - avoid unnecessary 401 errors for guests
    const token = localStorage.getItem('token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const response = await authAPI.getMe();
      if (response.success) {
        setUser(response.data.user);
      } else {
        setUser(null);
        // Clear invalid token
        localStorage.removeItem('token');
      }
    } catch (error) {
      // Handle 401 silently - user is not authenticated, which is fine
      setUser(null);
      // Clear invalid token
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Prevent double execution in React StrictMode
    if (initRef.current) return;
    initRef.current = true;
    checkAuth();
  }, []);

  const login = async (email, password) => {
    const response = await authAPI.login({ email, password });
    if (response.success) {
      if (response.data?.token) {
        localStorage.setItem('token', response.data.token);
      }
      setUser(response.data.user);
    }
    return response;
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {}
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
