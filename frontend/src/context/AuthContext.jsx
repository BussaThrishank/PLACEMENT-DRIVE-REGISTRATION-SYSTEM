import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getMeApi, loginApi, registerStudentApi } from '../api/authApi';
import { getStoredToken, setStoredToken } from '../api/client';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const response = await getMeApi();
      setUser(response.data.user);
      return response.data.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleUnauthorized = (event) => {
      clearSession();
      const message =
        event?.detail?.message || 'Your session has expired. Please log in again.';
      toast.error(message, 'Session Expired');
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [clearSession, toast]);

  const login = useCallback(async (credentials) => {
    const response = await loginApi(credentials);
    const { token, user: loggedInUser } = response.data;
    setStoredToken(token);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload) => {
    const response = await registerStudentApi(payload);
    const { token, user: createdUser } = response.data;
    setStoredToken(token);
    setUser(createdUser);
    return createdUser;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    toast.info('You have been securely signed out.', 'Signed Out');
  }, [clearSession, toast]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isStudent: user?.role === 'student',
        isOfficer: user?.role === 'placement_officer',
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
