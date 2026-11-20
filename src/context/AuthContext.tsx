import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../utils/api.ts';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  profile_picture?: string | null;
  created_at?: string;
  is_admin: boolean;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

interface AuthContextValue {
  accessToken: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAuthReady: boolean;
  authNotice: string | null;
  login: (response: LoginResponse) => void;
  updateProfilePicture: (profilePicture: string | null) => void;
  logout: (notice?: string) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [accessToken, setAccessToken] = useState(
    () => localStorage.getItem('access_token') || localStorage.getItem('quran_auth_token')
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(
    () => !localStorage.getItem('access_token') && !localStorage.getItem('quran_auth_token')
  );
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    if (!accessToken) {
      setUser(null);
      setIsAuthReady(true);
      return () => {
        isCurrent = false;
      };
    }

    setIsAuthReady(false);
    const verifySession = async () => {
      try {
        const response = await apiFetch('/api/auth/me');
        if (!response.ok) {
          const payload = await response.json().catch(() => null) as { detail?: unknown } | null;
          if (response.status === 401) {
            localStorage.removeItem('access_token');
            localStorage.removeItem('quran_auth_token');
            localStorage.removeItem('quran_auth_user');
            if (isCurrent) {
              setAccessToken(null);
              setAuthNotice('Your session expired. Please sign in again.');
            }
            return;
          }
          const detail = typeof payload?.detail === 'string' ? payload.detail : null;
          throw new Error(detail || `Unable to verify your account (status ${response.status}).`);
        }

        const verifiedUser = await response.json() as AuthUser;
        if (
          typeof verifiedUser.id !== 'number' ||
          typeof verifiedUser.name !== 'string' ||
          typeof verifiedUser.email !== 'string' ||
          typeof verifiedUser.is_admin !== 'boolean'
        ) {
          throw new Error('The server returned an invalid account profile.');
        }
        if (isCurrent) {
          localStorage.setItem('quran_auth_user', JSON.stringify(verifiedUser));
          setUser(verifiedUser);
          setAuthNotice(null);
        }
      } catch (error) {
        if (isCurrent) {
          setUser(null);
          setAuthNotice(error instanceof Error ? error.message : 'Unable to verify your account.');
        }
      } finally {
        if (isCurrent) setIsAuthReady(true);
      }
    };
    void verifySession();

    return () => {
      isCurrent = false;
    };
  }, [accessToken]);

  const login = (response: LoginResponse) => {
    if (!response.access_token || !response.user) {
      throw new Error('The login response did not include an access token and user.');
    }

    localStorage.setItem('access_token', response.access_token);
    localStorage.setItem('quran_auth_token', response.access_token);
    localStorage.setItem('quran_auth_user', JSON.stringify(response.user));
    setAccessToken(response.access_token);
    setUser(response.user);
    setIsAuthReady(true);
    setAuthNotice(null);
  };

  const updateProfilePicture = (profilePicture: string | null) => {
    if (!user) {
      throw new Error('Cannot update a profile picture without an authenticated user.');
    }

    const updatedUser = { ...user, profile_picture: profilePicture };
    localStorage.setItem('quran_auth_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const logout = (notice?: string) => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('quran_auth_token');
    localStorage.removeItem('quran_auth_user');
    setAccessToken(null);
    setUser(null);
    setIsAuthReady(true);
    setAuthNotice(notice || null);
  };

  const value = useMemo(
    () => ({
      accessToken,
      user,
      isAuthenticated: Boolean(accessToken && user),
      isAuthReady,
      authNotice,
      login,
      updateProfilePicture,
      logout,
    }),
    [accessToken, user, isAuthReady, authNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
};
