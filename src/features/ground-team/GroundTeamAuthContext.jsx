'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getUserErrorMessage } from '../../lib/apiError.js';
import { authSession } from '../../lib/authSession.js';
import { authService } from '../auth/authService.js';
import { notificationService } from '../notifications/notificationService.js';

const GroundTeamAuthContext = createContext(null);

export function GroundTeamAuthProvider({ children }) {
  const initial = authSession.getSnapshot();
  const initialValid = initial.isAuthenticated && initial.user?.role === 'GROUND_TEAM';

  const [authStatus, setAuthStatus] = useState(
    initialValid ? 'authenticated' : 'restoring'
  ); // 'restoring' | 'authenticated' | 'unauthenticated'
  const [user, setUser] = useState(initialValid ? initial.user : null);
  const [token, setToken] = useState(initialValid ? initial.accessToken : '');
  const [authError, setAuthError] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  const syncFromStore = useCallback((snapshot) => {
    if (snapshot.isAuthenticated && snapshot.user?.role === 'GROUND_TEAM') {
      setUser(snapshot.user);
      setToken(snapshot.accessToken);
      setAuthStatus('authenticated');
    } else if (!snapshot.isAuthenticated) {
      setUser(null);
      setToken('');
      setUnreadCount(0);
      setAuthStatus('unauthenticated');
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (!authSession.getAccessToken() || authSession.getRole() !== 'GROUND_TEAM') {
      setUnreadCount(0);
      return 0;
    }
    try {
      const res = await notificationService.getUnreadCount();
      const count = Number(res?.data?.unreadCount ?? 0);
      setUnreadCount(count);
      return count;
    } catch {
      return 0;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribe = authSession.subscribe((snapshot) => {
      if (!active) return;
      syncFromStore(snapshot);
    });

    const unsubExpired = authSession.onSessionExpired(() => {
      if (!active) return;
      setAuthError('Your session expired. Please sign in again to continue.');
      setUser(null);
      setToken('');
      setUnreadCount(0);
      setAuthStatus('unauthenticated');
    });

    const restore = async () => {
      const snap = authSession.getSnapshot();
      if (snap.isAuthenticated && snap.user?.role === 'GROUND_TEAM') {
        setAuthStatus('authenticated');
        await refreshUnreadCount();
        return;
      }

      try {
        const res = await authService.refreshToken(undefined, { sessionStore: authSession });
        if (!active) return;
        const restoredUser = res?.data?.user;
        if (!restoredUser || restoredUser.role !== 'GROUND_TEAM') {
          await authService.logout({ allDevices: false }, { sessionStore: authSession }).catch(() => {});
          setAuthStatus('unauthenticated');
          return;
        }
        setUser(restoredUser);
        setToken(res.data.tokens.accessToken);
        setAuthStatus('authenticated');
        await refreshUnreadCount();
      } catch {
        if (!active) return;
        authSession.clearSession({ expired: false });
        setAuthStatus('unauthenticated');
      }
    };

    restore();

    return () => {
      active = false;
      unsubscribe();
      unsubExpired();
    };
  }, [refreshUnreadCount, syncFromStore]);

  const loginGroundTeam = useCallback(
    async ({ email, password }) => {
      setAuthError('');
      try {
        const res = await authService.login({ email, password }, { sessionStore: authSession });
        const signedInUser = res?.data?.user;
        if (!signedInUser || signedInUser.role !== 'GROUND_TEAM') {
          await authService.logout({}, { sessionStore: authSession }).catch(() => {});
          const msg = 'Ground Team portal access requires an active GROUND_TEAM account.';
          setAuthError(msg);
          throw new Error(msg);
        }
        setUser(signedInUser);
        setToken(res.data.tokens.accessToken);
        setAuthStatus('authenticated');
        await refreshUnreadCount();
        return signedInUser;
      } catch (err) {
        const msg = getUserErrorMessage(err);
        setAuthError(msg);
        throw err;
      }
    },
    [refreshUnreadCount]
  );

  const logoutGroundTeam = useCallback(async () => {
    setAuthError('');
    await authService.logout({}, { sessionStore: authSession }).catch(() => {
      authSession.clearSession({ expired: false });
    });
    setUser(null);
    setToken('');
    setUnreadCount(0);
    setAuthStatus('unauthenticated');
  }, []);

  const updateCachedUser = useCallback((nextUser) => {
    if (nextUser) {
      authSession.setUser(nextUser);
      setUser(nextUser);
    }
  }, []);

  return (
    <GroundTeamAuthContext.Provider
      value={{
        authStatus,
        isAuthenticated: authStatus === 'authenticated',
        user,
        token,
        authError,
        unreadCount,
        refreshUnreadCount,
        loginGroundTeam,
        logoutGroundTeam,
        updateCachedUser,
      }}
    >
      {children}
    </GroundTeamAuthContext.Provider>
  );
}

export function useGroundTeamAuth() {
  const ctx = useContext(GroundTeamAuthContext);
  if (!ctx) {
    throw new Error('useGroundTeamAuth must be used within a GroundTeamAuthProvider');
  }
  return ctx;
}
