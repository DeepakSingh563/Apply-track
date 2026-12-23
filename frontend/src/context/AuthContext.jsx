import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { performRefresh, setAccessToken, setAuthFailureHandler } from '../services/api';

const AuthContext = createContext(null);
const SESSION_HINT_KEY = 'applytrack_has_session';

function setSessionHint(active) {
  try {
    if (active) localStorage.setItem(SESSION_HINT_KEY, '1');
    else localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function getSessionHint() {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => getSessionHint());

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setSessionHint(false);
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(clearSession);
  }, [clearSession]);

  useEffect(() => {
    if (!getSessionHint()) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    async function restoreSession() {
      try {
        const data = await performRefresh();
        if (active && data?.user) {
          setUser(data.user);
        } else if (active) {
          clearSession();
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const res = await api.post('/auth/login', { ...credentials, clientType: 'web' });
    const { user: loggedInUser, accessToken } = res.data.data;
    setAccessToken(accessToken);
    setSessionHint(true);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await api.post('/auth/register', { ...payload, clientType: 'web' });
    const { user: createdUser, accessToken } = res.data.data;
    setAccessToken(accessToken);
    setSessionHint(true);
    setUser(createdUser);
    return createdUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const res = await api.get('/auth/me');
    setUser(res.data.data.user);
    return res.data.data.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        setUser,
        refreshUser,
        clearSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
