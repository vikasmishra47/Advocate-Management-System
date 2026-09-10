import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import * as authService from '../services/authService';
import { getStoredToken, setStoredToken, setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);
const USER_KEY = 'ams_user';

function readUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => readUser());
  const [ready, setReady] = useState(false);

  const persist = useCallback((nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken);
    setStoredToken(nextToken);
    if (nextUser) localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    else localStorage.removeItem(USER_KEY);
  }, []);

  const logout = useCallback(() => {
    persist(null, null);
  }, [persist]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      persist(null, null);
    });
  }, [persist]);

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      if (!token) {
        setReady(true);
        return;
      }
      try {
        const me = await authService.getMe();
        if (!cancelled) persist(me, token);
      } catch {
        if (!cancelled) persist(null, null);
      } finally {
        if (!cancelled) setReady(true);
      }
    }
    hydrate();
    return () => {
      cancelled = true;
    };
  }, [token, persist]);

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials);
      persist(data.user, data.token);
      return data;
    },
    [persist]
  );

  const register = useCallback(
    async (payload) => {
      const data = await authService.register(payload);
      persist(data.user, data.token);
      return data;
    },
    [persist]
  );

  const applyUser = useCallback(
    (nextUser) => {
      persist(nextUser, token);
    },
    [persist, token]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      ready,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
      register,
      applyUser,
    }),
    [user, token, ready, login, logout, register, applyUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function ProtectedRoute({ children }) {
  const { isAuthenticated, ready, user } = useAuth();
  const location = useLocation();
  if (!ready) {
    return (
      <div className="loader-block">
        <div className="spinner" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (user?.role === 'client') {
    return <Navigate to="/portal" replace />;
  }
  return children;
}

export function PortalRoute({ children }) {
  const { isAuthenticated, ready, user } = useAuth();
  const location = useLocation();
  if (!ready) {
    return (
      <div className="loader-block">
        <div className="spinner" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (user?.role !== 'client') {
    return <Navigate to="/" replace />;
  }
  return children;
}
