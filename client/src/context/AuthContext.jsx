import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [partner, setPartner] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('accessToken') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      authService
        .getMe(token)
        .then((res) => {
          if (res.success) {
            setUser(res.data.user);
            setPartner(res.data.partner);
          } else {
            logout();
          }
        })
        .catch(() => logout())
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    if (res.success && res.data.accessToken) {
      setToken(res.data.accessToken);
      localStorage.setItem('accessToken', res.data.accessToken);
      setUser(res.data.user);
      setPartner(res.data.partner);
    }
    return res;
  };

  const register = async (userData) => {
    const res = await authService.register(userData);
    if (res.success && res.data.accessToken) {
      setToken(res.data.accessToken);
      localStorage.setItem('accessToken', res.data.accessToken);
      setUser(res.data.user);
      setPartner(res.data.partner);
    }
    return res;
  };

  const logout = () => {
    authService.logout().catch(() => {});
    setToken(null);
    setUser(null);
    setPartner(null);
    localStorage.removeItem('accessToken');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        partner,
        token,
        loading,
        isAuthenticated: !!user,
        isPartnerPending: partner?.verificationStatus === 'PENDING',
        login,
        register,
        logout,
      }}
    >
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
