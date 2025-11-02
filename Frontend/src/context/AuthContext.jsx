// src/context/AuthContext.jsx
import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();
const TOKEN_KEYS = ['token', 'authToken'];

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // util: lit le 1er token trouvé (token ou authToken)
  const readTokenFromStorage = () => {
    for (const key of TOKEN_KEYS) {
      const t = localStorage.getItem(key);
      if (t) return t;
    }
    return null;
  };

  // util: écrit le token sur les deux clés pour compat
  const writeTokenToStorage = (t) => {
    TOKEN_KEYS.forEach((k) => localStorage.setItem(k, t));
  };

  // util: supprime les deux
  const removeTokenFromStorage = () => {
    TOKEN_KEYS.forEach((k) => localStorage.removeItem(k));
  };

  useEffect(() => {
    // Hydrate au démarrage
    const t = readTokenFromStorage();
    const storedUser = localStorage.getItem('user');
    if (t && storedUser) {
      setToken(t);
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        setUser(null);
      }
    }
    setIsLoading(false);
  }, []);

  // (optionnel) sync multi-onglets
  useEffect(() => {
    const onStorage = () => {
      const t = readTokenFromStorage();
      const storedUser = localStorage.getItem('user');
      setToken(t);
      setUser(storedUser ? JSON.parse(storedUser) : null);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = (newToken, userData) => {
    setToken(newToken);
    setUser(userData);
    writeTokenToStorage(newToken);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    removeTokenFromStorage();
    localStorage.removeItem('user');
  };

  const isAuthenticated = () => !!token && !!user;
  const getRole = () => user?.role || null;

  const value = {
    user,
    token,
    isLoading,
    login,
    logout,
    isAuthenticated,
    getRole,
    setUser,     // pratique quand tu mets à jour le profil
    setToken,    // si jamais tu rafraîchis un token
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
