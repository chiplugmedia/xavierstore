import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authService } from '../services/api';
import { authenticateWithBiometrics } from '../utils/webauthn';
import { secureStorage } from '../utils/secureStorage';

export interface User {
  id: number;
  username: string;
  email: string;
  role: 'admin' | 'manager' | 'driver' | 'user' | 'vendor' | 'assistant';
  firstname?: string;
  lastname?: string;
  phone?: string;
  balance?: number;
  funds?: number;
  verified?: number;
  image?: string;
  kyc_selfie?: string;
}

export function getRoleHomePath(role?: string | null): string {
  const cleanRole = (role || 'user').toLowerCase().trim();
  switch (cleanRole) {
    case 'admin':
      return '/admin';
    // old staff roles (manager / assistant areas were removed) use the normal dashboard
    case 'user':
    case 'vendor':
    case 'driver':
    default:
      return '/dashboard';
  }
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    credentialsOrUsername: { username?: string; email?: string; password?: string } | string,
    password?: string
  ) => Promise<User>;
  biometricLogin: (identifier?: string) => Promise<User>;
  register: (data: any) => Promise<any>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const defaultAuthContext: AuthContextType = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => { throw new Error('Auth not initialized'); },
  biometricLogin: async () => { throw new Error('Auth not initialized'); },
  register: async () => { throw new Error('Auth not initialized'); },
  logout: async () => {},
  refreshUser: async () => {},
};

const AuthContext = createContext<AuthContextType>(defaultAuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const token = secureStorage.getAuthToken();
    if (!token) return null;
    return secureStorage.getAuthUser<User>();
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => {
    const token = secureStorage.getAuthToken();
    const stored = secureStorage.getAuthUser();
    // If we have both token and stored user, we are ready immediately
    if (token && stored) return false;
    return false;
  });

  const saveUser = (u: User | null) => {
    setUser(u);
    secureStorage.setAuthUser(u);
  };

  const refreshUser = async () => {
    try {
      const token = secureStorage.getAuthToken();
      if (!token) {
        saveUser(null);
        return;
      }
      const res = await authService.getMe();
      if (res.data?.success && res.data?.user) {
        const normalizedUser: User = {
          ...res.data.user,
          role: (res.data.user.role || 'user').toLowerCase().trim(),
        };
        saveUser(normalizedUser);
      } else {
        saveUser(null);
        secureStorage.clearAllAuthData();
      }
    } catch (err: any) {
      // If server returned 401 Unauthorized or 403 Forbidden, session is expired
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        saveUser(null);
        secureStorage.clearAllAuthData();
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (
    credentialsOrUsername: { username?: string; email?: string; password?: string } | string,
    passwordArg?: string
  ) => {
    let payload: { username?: string; email?: string; password: string };
    if (typeof credentialsOrUsername === 'string') {
      payload = {
        username: credentialsOrUsername,
        password: passwordArg || '',
      };
    } else {
      payload = {
        username: credentialsOrUsername.username,
        email: credentialsOrUsername.email,
        password: credentialsOrUsername.password || passwordArg || '',
      };
    }

    const res = await authService.login(payload);
    if (res.data?.success && res.data?.user) {
      if (res.data?.token) {
        secureStorage.setAuthToken(res.data.token);
      }

      // Record server session expiration metadata
      if (res.data?.inactivityExpiresAt || res.data?.sessionId) {
        secureStorage.setSessionMeta({
          sessionId: res.data.sessionId,
          inactivityExpiresAt: res.data.inactivityExpiresAt,
          maxLifetimeExpiresAt: res.data.maxLifetimeExpiresAt,
          warningWindowMs: res.data.warningWindowMs || 2 * 60 * 1000,
          lastActiveClientTime: Date.now(),
        });
      }

      const normalizedUser: User = {
        ...res.data.user,
        role: (res.data.user.role || 'user').toLowerCase().trim(),
      };

      saveUser(normalizedUser);

      if (typeof window !== 'undefined') {
        if (res.data?.token) {
          localStorage.setItem('logtek_biometric_token', res.data.token);
        }
        localStorage.setItem('logtek_biometric_user', JSON.stringify(normalizedUser));
        if (normalizedUser.username) {
          localStorage.setItem('logtek_biometric_username', normalizedUser.username);
        }
        localStorage.setItem('logtek_native_biometric_enabled', 'true');
      }

      return normalizedUser;
    }
    throw new Error(res.data?.error || 'Login failed');
  };

  const biometricLogin = async (identifier?: string) => {
    const res = await authenticateWithBiometrics(identifier);
    const rawUser = res.data?.user || res.user;
    const token = res.data?.token || res.token;
    if (token) {
      secureStorage.setAuthToken(token);
    }

    const sessionData = res.data || res;
    if (sessionData?.inactivityExpiresAt || sessionData?.sessionId) {
      secureStorage.setSessionMeta({
        sessionId: sessionData.sessionId,
        inactivityExpiresAt: sessionData.inactivityExpiresAt,
        maxLifetimeExpiresAt: sessionData.maxLifetimeExpiresAt,
        warningWindowMs: sessionData.warningWindowMs || 2 * 60 * 1000,
        lastActiveClientTime: Date.now(),
      });
    }

    if (rawUser) {
      const normalizedUser: User = {
        ...rawUser,
        role: (rawUser.role || 'user').toLowerCase().trim(),
      };
      saveUser(normalizedUser);
      return normalizedUser;
    }
    await refreshUser();
    return secureStorage.getAuthUser() as User;
  };

  const register = async (data: any) => {
    const res = await authService.register(data);
    if (res.data?.token) {
      secureStorage.setAuthToken(res.data.token);
    }
    return res.data;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (_) {
    } finally {
      secureStorage.clearAllAuthData();
      saveUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        biometricLogin,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  return context || defaultAuthContext;
}

