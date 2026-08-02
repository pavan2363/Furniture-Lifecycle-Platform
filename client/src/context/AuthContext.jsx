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
          if (res.success && res.data?.user?.isVerified) {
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
    if (res.success && res.data?.accessToken) {
      setToken(res.data.accessToken);
      localStorage.setItem('accessToken', res.data.accessToken);
      setUser(res.data.user);
      setPartner(res.data.partner);
    }
    return res;
  };

  /**
   * Registration NEVER saves tokens or authenticates sessions.
   * OTP verification is strictly required.
   */
  const register = async (userData) => {
    const res = await authService.register(userData);
    return res;
  };

  /**
   * Sole location where an authenticated session is created upon successful OTP verification.
   */
  const verifyOtp = async (email, otp) => {
    try {
      const response = await fetch('http://localhost:5000/api/v1/email/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      });
      const res = await response.json();
      if (response.ok && res.success && res.data?.accessToken) {
        setToken(res.data.accessToken);
        localStorage.setItem('accessToken', res.data.accessToken);
        setUser(res.data.user);
        setPartner(res.data.partner);
      }
      return { ok: response.ok, status: response.status, data: res };
    } catch (error) {
      return {
        ok: false,
        status: 500,
        data: { message: error.message || 'Unable to connect to authentication server at http://localhost:5000.' },
      };
    }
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
        verifyOtp,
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
