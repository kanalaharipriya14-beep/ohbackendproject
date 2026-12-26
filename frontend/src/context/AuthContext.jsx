import { createContext, useCallback, useEffect, useState } from 'react';
import { authService, notificationService } from '../services';
import { setUnauthorizedHandler } from '../services/api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const clearSessionState = useCallback(() => {
    setUser(null);
    setUnreadCount(0);
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const res = await notificationService.getAll({ unreadOnly: 'true' });
      setUnreadCount(res.data?.unreadCount || 0);
    } catch {
      // Silently ignore if not authenticated
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await authService.getMe();
      const fetchedUser = res.data?.user || null;
      setUser(fetchedUser);
      setUnreadCount(fetchedUser?.unreadNotifications || 0);
      return fetchedUser;
    } catch {
      clearSessionState();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSessionState]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Register global 401 expiry handler on Axios client
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSessionState();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSessionState]);

  // Re-verify session if browser restores a page from Back-Forward Cache (bfcache)
  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) {
        refreshUser();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [refreshUser]);

  const login = useCallback(async (credentials) => {
    const res = await authService.login(credentials);
    const loggedInUser = res.data?.user;
    setUser(loggedInUser);
    setUnreadCount(0);
    notificationService
      .getAll({ unreadOnly: 'true' })
      .then((n) => setUnreadCount(n.data?.unreadCount || 0))
      .catch(() => {});
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await authService.register(payload);
    const createdUser = res.data?.user;
    setUser(createdUser);
    setUnreadCount(1);
    return createdUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Even if request fails, clear local auth state immediately
    } finally {
      clearSessionState();
      try {
        sessionStorage.clear();
      } catch {
        // Ignore storage restrictions
      }
    }
  }, [clearSessionState]);

  const value = {
    user,
    setUser,
    loading,
    isAuthenticated: Boolean(user),
    unreadCount,
    setUnreadCount,
    refreshUnreadCount,
    refreshUser,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
